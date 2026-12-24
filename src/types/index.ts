import type { components } from "../services/openapi";
import type { Rows, UUID, SofaScoreId } from "./database.types";
export type { UUID, SofaScoreId };
export type Match = Rows["matches"];
export type Team = Rows["teams"];
export type Player = Rows["players"];
export type Competition = Rows["competitions"];
export type MatchEvent = Rows["match_events"];
export type MatchStats = Rows["match_stats"];
export type PlayerStats = Rows["player_stats"];
export type Lineup = Rows["lineups"];
export type Formation = Rows["formations"];
export type Shot = Rows["shots"];
export type MatchState = Rows["match_state"];
// API and file contracts, independent of persisted database rows.
export type Prediction = components["schemas"]["Prediction"];
export interface Simulation {
  match_id: UUID;
  iterations: number;
  seed: number;
  prediction: Prediction;
}
export interface PlayerPrediction {
  player_id: UUID;
  market: string;
  probability: number;
  generated_at: string;
  model_version: string;
}
export interface MatchSnapshot {
  match_id: UUID;
  captured_at: string;
  state: MatchState;
}
export type Score = [number, number];
export interface SportRow {
  match_id: SofaScoreId | string;
  home_team: string;
  away_team: string;
  phase: "pre" | "ht" | "live" | "ft";
  read_at: string;
  start_time: string;
  score?: Score | null;
  normal_score?: Score | null;
  sport?: { w?: number[] } | null;
}
export interface SportImport {
  schema: "sport.favs.v1";
  percentage_units: "0-100";
  rows: SportRow[];
}

export type MatchView = Pick<
  Match,
  "id" | "start_time" | "status" | "home_team" | "away_team"
> &
  Partial<Match> & {
    last_seen_at?: string | null;
    scheduled_start_ts?: number | null;
    kickoff_offset_min?: number | null;
    display_home_score?: number | null;
    display_away_score?: number | null;
    score_mismatch?: boolean;
    score_source?: string;
    event_score_home?: number;
    event_score_away?: number;
  };
export type PlayerView = Partial<Player> & {
  teams?: Partial<Team> | null;
  grouped_position?: string;
  id: string;
  full_name: string;
  stats?: ReturnType<
    typeof import("../utils/playerStatsAggregator").attachAggregatedStats
  >[number]["stats"];
};

export type Standing = {
  id: string | null;
  name: string;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  games: number;
  goalsFor: number;
  goalsAgainst: number;
  country: string;
  league: string;
  logo_url: string | null;
  goalDifference: number;
  goalsPerMatch: number;
  goalsConcededPerMatch: number;
  form?: string[];
  formScore?: number;
};
export type FormTeam = {
  team_id: string;
  name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  lastResults: string[];
  points: number;
  winPct: number;
  goal_diff: number;
  last5: string[];
};
export type EventView = Partial<MatchEvent> &
  Pick<MatchEvent, "event_type" | "team"> & { team_side?: string };
export type LineupView = Omit<Lineup, "created_at"> & {
  players?: Partial<Player> | null;
};
export type StatView = Partial<PlayerStats> & {
  teams?: { name: string } | null;
  players?: Partial<Player> | null;
};
export type Sides<T> = { home: T; away: T };
export type Scorer = {
  id: string;
  minute: number | null;
  player: string;
  team: string;
  type: string;
  isOwnGoal: boolean;
  isPenalty: boolean;
};
export function isUUID(value: unknown): value is UUID {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value)
  );
}

export type TeamSummary = Partial<Standing & FormTeam> & {
  name: string;
  sofascore_id?: SofaScoreId | null;
  emblem_url?: string;
  crest?: string;
  badge?: string;
  logo?: string;
};
export type MatchDetail = ReturnType<
  typeof import("../hooks/useMatchData").default
>;
