import {
  isUUID,
  type Sides,
  type StatView,
  type MatchStats,
  type Scorer,
  type LineupView,
} from "../types";
type EventDetail = Omit<MatchEvent, "match_id">;
import type { MatchView, MatchEvent, PlayerStats } from "../types";
// src/hooks/useMatchData.ts
import { useEffect, useMemo, useState, useCallback } from "react";
import supabase from "../services/supabase";
import { validateLiveStatus } from "../utils/matchStatusUtils";
import { reconcileSingle } from "../utils/reconcileScore";

export default function useMatchData(matchId: string | undefined) {
  const [match, setMatch] = useState<MatchView | null>(null);
  const [events, setEvents] = useState<EventDetail[]>([]);
  const [lineups, setLineups] = useState<Sides<LineupView[]>>({
    home: [],
    away: [],
  });
  const [formations, setFormations] = useState<Sides<string | null>>({
    home: null,
    away: null,
  });
  const [playerStats, setPlayerStats] = useState<StatView[]>([]);
  const [teamStats, setTeamStats] =
    useState<Sides<Partial<MatchStats> | null> | null>(null); // enriched aggregate from match_stats
  const [h2h, setH2h] = useState<MatchView[]>([]);
  const [loading, setLoading] = useState(true);
  const [bgRefreshing, setBgRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scorers, setScorers] = useState<Scorer[]>([]); // ordered goal scorers enriched

  const fetchMatch = useCallback(
    async (isBg = false) => {
      if (!isUUID(matchId)) {
        setError("Invalid match ID");
        setLoading(false);
        return;
      }
      try {
        setError(null);
        if (!isBg) setLoading(true);
        else setBgRefreshing(true);

        // 1) MATCH
        const { data: m, error: em } = await supabase
          .from("matches")
          .select(
            `
          id, home_team, away_team, home_score, away_score,
          start_time, status, status_type, minute,
          competition, competition_id, venue, round, season,
          home_team_id, away_team_id, league_priority,
          updated_at, current_period_start
        `,
          )
          .eq("id", matchId)
          .maybeSingle();
        if (em) throw em;
        // We'll temporarily assign match; after events fetch we will reconcile again with events for display_* fields.
        setMatch(m);

        // Early stop if no match
        if (!m) {
          setEvents([]);
          setLineups({ home: [], away: [] });
          setFormations({ home: null, away: null });
          setPlayerStats([]);
          setH2h([]);
          return;
        }

        // 2) EVENTS
        const { data: ev, error: eev } = await supabase
          .from("match_events")
          .select(
            `id, minute, event_type, player_name, team, description, created_at`,
          )
          .eq("match_id", matchId)
          .order("minute", { ascending: true });
        if (eev) throw eev;
        const eventsArr = ev || [];
        setEvents(eventsArr);
        // Derive scorers list (goal, penalty_goal, own_goal, penalty, own goal nuance)
        // --- GOAL EVENT NORMALIZATION --------------------------------------------------
        function buildSimplerScorers(
          matchRow: MatchView | null,
          rawEvents: EventDetail[],
        ) {
          if (!matchRow) return [];
          const targetHome =
            matchRow.display_home_score ?? matchRow.home_score ?? 0;
          const targetAway =
            matchRow.display_away_score ?? matchRow.away_score ?? 0;
          const goalLike = rawEvents.filter((e) =>
            ["goal", "penalty_goal", "own_goal"].includes(e.event_type),
          );
          // Stable sort: minute asc (null/negative last), then created_at, then id
          goalLike.sort((a, b) => {
            const ma = (a.minute ?? 9999) < 0 ? 9998 : (a.minute ?? 9999);
            const mb = (b.minute ?? 9999) < 0 ? 9998 : (b.minute ?? 9999);
            return (
              ma - mb ||
              new Date(a.created_at ?? 0).getTime() -
                new Date(b.created_at ?? 0).getTime() ||
              a.id.localeCompare(b.id)
            );
          });
          const dedupExact = [];
          const seen = new Set();
          for (const g of goalLike) {
            const creditedTeam =
              g.event_type === "own_goal"
                ? g.team === "home"
                  ? "away"
                  : g.team === "away"
                    ? "home"
                    : g.team
                : g.team;
            const key = `${creditedTeam}|${g.player_name || ""}|${
              g.event_type
            }|${g.minute ?? "na"}`;
            if (seen.has(key)) continue; // exact duplicate only
            seen.add(key);
            dedupExact.push({ ...g, creditedTeam });
          }
          // Trim extras if provider score lower (remove from end so earliest minutes remain)
          const homeEvents = dedupExact.filter(
            (g) => g.creditedTeam === "home",
          );
          const awayEvents = dedupExact.filter(
            (g) => g.creditedTeam === "away",
          );
          while (homeEvents.length > targetHome) homeEvents.pop();
          while (awayEvents.length > targetAway) awayEvents.pop();
          // Merge preserving original chronological order
          const keptIds = new Set(
            [...homeEvents, ...awayEvents].map((g) => g.id),
          );
          const finalOrdered = dedupExact.filter((g) => keptIds.has(g.id));
          return finalOrdered.map((e) => ({
            id: e.id,
            minute: e.minute,
            player: e.player_name || "Unknown",
            team: e.creditedTeam,
            type: e.event_type,
            isOwnGoal: e.event_type === "own_goal",
            isPenalty: e.event_type === "penalty_goal",
          }));
        }
        setScorers(buildSimplerScorers(m, eventsArr));

        // --- Score reconciliation (provider-first, consistent with listing cards) ---
        try {
          if (m) {
            const reconciled = reconcileSingle(m, eventsArr);
            setMatch(reconciled);
          }
        } catch (cause) {
          const recErr =
            cause instanceof Error ? cause : new Error(String(cause));
          console.warn("[useMatchData] score reconciliation failed", recErr);
        }

        // 3) LINEUPS
        const { data: lu, error: elu } = await supabase
          .from("lineups")
          .select(
            `
          id, match_id, team_id, player_id, position, jersey_number, is_starting, is_captain,
          players:player_id(id, full_name, position, number, nationality, date_of_birth)
        `,
          )
          .eq("match_id", matchId);
        if (elu) throw elu;

        // 3.1) FORMATIONS
        const { data: forms, error: eforms } = await supabase
          .from("formations")
          .select(`id, match_id, team_id, formation`)
          .eq("match_id", matchId);
        if (eforms) throw eforms;

        // Map home/away by team name (fallback) or team_id (ako postoji)
        const isHome = (row: LineupView) => {
          if (m?.home_team_id && row.team_id)
            return row.team_id === m.home_team_id;
          // fallback by name hint: team name je u events.team/ponekad u players? – nemamo; pretpostavimo prvih 11 podijelit ćemo po broju
          // bolji heuristics: ako team_id nema, split ćemo po is_starting + jersey_number i team ordering
          // ali imamo formations.team_id pa možemo detektirati:
          if (forms?.length) {
            const fh = forms.find((f) => f.formation && f.team_id);
            const fa = forms.find(
              (f) => f.formation && f.team_id && f.team_id !== fh?.team_id,
            );
            if (fh && fa) return row.team_id === fh.team_id;
          }
          // fallback na playerStats kasnije; ovdje default -> home
          return true;
        };

        const grouped: Sides<LineupView[]> = { home: [], away: [] };
        (lu || []).forEach((r) => {
          if (isHome(r)) grouped.home.push(r);
          else grouped.away.push(r);
        });
        setLineups(grouped);

        const fObj: Sides<string | null> = { home: null, away: null };
        if (forms?.length) {
          if (m?.home_team_id) {
            fObj.home =
              forms.find((f) => f.team_id === m.home_team_id)?.formation ||
              null;
            fObj.away =
              forms.find((f) => f.team_id === m.away_team_id)?.formation ||
              null;
          } else {
            // nema team_id – uzmi prva dva unique team_id iz lineups
            const ids = Array.from(
              new Set((lu || []).map((x) => x.team_id).filter(Boolean)),
            );
            fObj.home =
              forms.find((f) => f.team_id === ids[0])?.formation || null;
            fObj.away =
              forms.find((f) => f.team_id === ids[1])?.formation || null;
          }
        }
        setFormations(fObj);

        // 4) MATCH STATS (team level: possession, shots, corners ... )
        const { data: mst, error: emst } = await supabase
          .from("match_stats")
          .select(
            `match_id, team_id, possession, shots_total, shots_on_target, corners, fouls, offsides, yellow_cards, red_cards, passes, pass_accuracy, xg, saves, updated_at`,
          )
          .eq("match_id", matchId);
        if (emst) throw emst;
        console.log("[useMatchData] match_stats rows", mst);

        // Map stats to home/away based on team_id (fallback by comparing goals/passes later if IDs missing)
        let statsHome = null;
        let statsAway = null;
        if (mst && mst.length) {
          if (m?.home_team_id && m?.away_team_id) {
            statsHome = mst.find((s) => s.team_id === m.home_team_id) || null;
            statsAway = mst.find((s) => s.team_id === m.away_team_id) || null;
          } else if (mst.length === 2) {
            // no team ids -> just assign deterministically
            statsHome = mst[0];
            statsAway = mst[1];
          }
        }
        setTeamStats({ home: statsHome, away: statsAway });

        // 5) PLAYER STATS
        const { data: ps, error: eps } = await supabase
          .from("player_stats")
          .select(
            `
          id, match_id, player_id, team_id,
          goals, assists, shots_total, shots_on_target, passes, tackles, minutes_played, rating, touches,
          players:player_id(id, full_name, position, number),
          teams:team_id(id, name)
        `,
          )
          .eq("match_id", matchId);
        if (eps) throw eps;
        console.log("[useMatchData] raw player_stats", ps);
        // alias shots_total -> shots for backwards compatibility with existing aggregation logic
        setPlayerStats((ps || []).map((r) => ({ ...r, shots: r.shots_total })));

        // 6) H2H – zadnjih 10 susreta po nazivima ekipa (dok ne povežemo team_id svugdje)
        const { data: h, error: eh } = await supabase
          .from("matches")
          .select(
            "id, home_team, away_team, home_score, away_score, start_time, competition, status",
          )
          .or(
            `and(home_team.eq.${m.home_team},away_team.eq.${m.away_team}),and(home_team.eq.${m.away_team},away_team.eq.${m.home_team})`,
          )
          .neq("id", matchId)
          .order("start_time", { ascending: false })
          .limit(10);
        if (eh) throw eh;
        setH2h(h || []);
      } catch (cause) {
        const e = cause instanceof Error ? cause : new Error(String(cause));
        console.error(e);
        setError(e.message || "Failed loading match");
      } finally {
        setLoading(false);
        setBgRefreshing(false);
      }
    },
    [matchId],
  );

  useEffect(() => {
    fetchMatch(false);
  }, [fetchMatch]);

  // auto refresh kad je live
  useEffect(() => {
    if (!match) return;
    const status = validateLiveStatus(match);
    if (status === "live" || status === "ht") {
      const t = setInterval(() => fetchMatch(true), 30000);
      return () => clearInterval(t);
    }
  }, [match, fetchMatch]);

  const homeName = match?.home_team || "Home";
  const awayName = match?.away_team || "Away";

  const agg = useMemo(() => {
    // jednostavna agregacija iz playerStats (shots/goals/pass/tackles)
    const sum = (rows: StatView[], f: keyof StatView) =>
      rows.reduce((a, b) => a + (Number(b[f]) || 0), 0);

    const byHome = playerStats.filter((r) =>
      match?.home_team_id
        ? r.team_id === match.home_team_id
        : r.teams?.name === homeName,
    );
    const byAway = playerStats.filter((r) =>
      match?.away_team_id
        ? r.team_id === match.away_team_id
        : r.teams?.name === awayName,
    );

    return {
      home: {
        goals: sum(byHome, "goals"),
        shots: sum(byHome, "shots_total"),
        passes: sum(byHome, "passes"),
        tackles: sum(byHome, "tackles"),
      },
      away: {
        goals: sum(byAway, "goals"),
        shots: sum(byAway, "shots_total"),
        passes: sum(byAway, "passes"),
        tackles: sum(byAway, "tackles"),
      },
    };
  }, [playerStats, match, homeName, awayName]);

  // Combined rich stats object for UI (prefers match_stats table, falls back to agg)
  const richStats = useMemo(() => {
    if (!teamStats) return null;
    const normalizeNum = (v: unknown) =>
      v === null || v === undefined ? null : Number(v);
    const pct = (v: unknown) =>
      v === null || v === undefined ? null : Number(v);

    const home: Partial<MatchStats> = teamStats.home || {};
    const away: Partial<MatchStats> = teamStats.away || {};

    return {
      possession: {
        label: "Possession",
        home: pct(home.possession),
        away: pct(away.possession),
        type: "percent",
      },
      shots_total: {
        label: "Shots",
        home: normalizeNum(home.shots_total) ?? agg.home.shots,
        away: normalizeNum(away.shots_total) ?? agg.away.shots,
      },
      shots_on_target: {
        label: "Shots on Target",
        home: normalizeNum(home.shots_on_target),
        away: normalizeNum(away.shots_on_target),
      },
      corners: {
        label: "Corners",
        home: normalizeNum(home.corners),
        away: normalizeNum(away.corners),
      },
      fouls: {
        label: "Fouls",
        home: normalizeNum(home.fouls),
        away: normalizeNum(away.fouls),
      },
      offsides: {
        label: "Offsides",
        home: normalizeNum(home.offsides),
        away: normalizeNum(away.offsides),
      },
      yellow_cards: {
        label: "Yellow Cards",
        home: normalizeNum(home.yellow_cards),
        away: normalizeNum(away.yellow_cards),
      },
      red_cards: {
        label: "Red Cards",
        home: normalizeNum(home.red_cards),
        away: normalizeNum(away.red_cards),
      },
      passes: {
        label: "Passes",
        home: normalizeNum(home.passes) ?? agg.home.passes,
        away: normalizeNum(away.passes) ?? agg.away.passes,
      },
      pass_accuracy: {
        label: "Pass Accuracy",
        home: pct(home.pass_accuracy),
        away: pct(away.pass_accuracy),
        type: "percent",
      },
      xg: {
        label: "xG",
        home: normalizeNum(home.xg),
        away: normalizeNum(away.xg),
        precision: 2,
      },
      saves: {
        label: "Saves",
        home: normalizeNum(home.saves),
        away: normalizeNum(away.saves),
      },
      updated_at:
        teamStats.home?.updated_at || teamStats.away?.updated_at || null,
    };
  }, [teamStats, agg]);

  return {
    match,
    events,
    lineups,
    formations,
    playerStats,
    teamStats,
    richStats,
    scorers,
    h2h,
    agg,
    loading,
    bgRefreshing,
    error,
    refetch: () => fetchMatch(true),
  };
}
