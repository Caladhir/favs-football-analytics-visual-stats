import type { SportRow, Score } from "../types/index.ts";
function record(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
const fields = (v: unknown) => (record(v) ? v : {});
function row(v: unknown): v is SportRow {
  if (!record(v)) return false;
  return (
    (typeof v.match_id === "number" || typeof v.match_id === "string") &&
    typeof v.phase === "string" &&
    typeof v.start_time === "string" &&
    typeof v.read_at === "string" &&
    name(v.home_team) &&
    name(v.away_team) &&
    (v.score == null || score(v.score)) &&
    (v.normal_score == null || score(v.normal_score)) &&
    (v.sport == null ||
      (record(v.sport) &&
        (v.sport.w == null ||
          (Array.isArray(v.sport.w) && v.sport.w.every(Number.isFinite)))))
  );
}
const validTime = (t: unknown) =>
  typeof t === "string" &&
  /(Z|[+-]\d\d:\d\d)$/.test(t) &&
  Number.isFinite(Date.parse(t));
const score = (a: unknown): a is Score =>
  Array.isArray(a) &&
  a.length === 2 &&
  a.every((n) => Number.isInteger(n) && n >= 0 && n < 100);
const name = (s: unknown) => typeof s === "string" && s.trim().length > 0;
export function results(events: unknown[], readAt: string) {
  const rows = [];
  for (const value of events) {
    if (!record(value) || typeof value.startTimestamp !== "number") continue;
    const e = {
      ...value,
      id: value.id,
      startTimestamp: value.startTimestamp,
      status: fields(value.status),
      homeTeam: fields(value.homeTeam),
      awayTeam: fields(value.awayTeam),
      homeScore: fields(value.homeScore),
      awayScore: fields(value.awayScore),
      tournament: fields(value.tournament),
    };
    if (e?.status?.type !== "finished" || !Number.isInteger(e.startTimestamp))
      continue;
    const time = new Date(e.startTimestamp * 1000);
    if (!Number.isFinite(+time)) continue;
    const ft = [e.homeScore?.current, e.awayScore?.current];
    const normal = [e.homeScore?.normaltime, e.awayScore?.normaltime];
    rows.push({
      match_id: e.id,
      home_team: e.homeTeam?.name,
      away_team: e.awayTeam?.name,
      home_team_id: e.homeTeam?.id,
      away_team_id: e.awayTeam?.id,
      competition: e.tournament?.name,
      phase: "ft",
      start_time: time.toISOString(),
      read_at: readAt,
      score: ft,
      normal_score: score(normal) ? normal : e.status.code === 100 ? ft : null,
      origin: "schedule",
    });
  }
  return rows;
}

export function preview(packets: unknown[]) {
  const seen = new Map<string, string>(),
    finals = new Map<string, SportRow>(),
    rows: SportRow[] = [];
  let skipped = 0;
  for (const p of packets) {
    if (
      !record(p) ||
      p.schema !== "sport.favs.v1" ||
      p.percentage_units !== "0-100" ||
      !Array.isArray(p.rows)
    )
      throw Error("Odaberi Sport → Izvezi za FAVS ili JSON iz batcha.");
    for (const r of p.rows) {
      if (
        !row(r) ||
        !/^[1-9]\d{0,14}$/.test(String(r?.match_id)) ||
        !name(r.home_team) ||
        !name(r.away_team) ||
        !validTime(r.start_time) ||
        !validTime(r.read_at) ||
        !["pre", "ht", "live", "ft"].includes(r.phase) ||
        (r.phase === "ft" &&
          (!score(r.score) || Date.parse(r.read_at) < Date.parse(r.start_time)))
      ) {
        skipped++;
        continue;
      }
      const id = String(r.match_id),
        k = [id, r.phase, Date.parse(r.read_at)].join("/");
      const value = JSON.stringify(r);
      if (seen.has(k)) {
        if (seen.get(k) !== value)
          throw Error("Različiti podaci za isti trenutak • " + id);
        skipped++;
        continue;
      }
      if (r.phase === "ft") {
        const old = finals.get(id);
        if (
          old &&
          (String(old.score) !== String(r.score) ||
            old.home_team !== r.home_team ||
            old.away_team !== r.away_team ||
            (score(old.normal_score) &&
              score(r.normal_score) &&
              String(old.normal_score) !== String(r.normal_score)))
        )
          throw Error("Provjeri konflikt rezultata • " + id);
        if (!old || score(r.normal_score)) finals.set(id, r);
      }
      seen.set(k, value);
      rows.push(r);
    }
  }
  const first = new Map<
    string,
    { read_at: string; w: number[]; result: Score }
  >();
  for (const r of rows) {
    const id = String(r.match_id),
      ft = finals.get(id),
      w = r.sport?.w;
    if (
      r.phase !== "pre" ||
      !score(ft?.normal_score) ||
      ft.home_team !== r.home_team ||
      ft.away_team !== r.away_team ||
      Date.parse(r.start_time) !== Date.parse(ft.start_time) ||
      Date.parse(r.read_at) >= Date.parse(ft.start_time) ||
      !Array.isArray(w) ||
      w.length !== 3 ||
      !w.every((x) => Number.isFinite(x) && x >= 0 && x <= 100) ||
      Math.abs(w.reduce((a, b) => a + b, 0) - 100) > 0.2
    )
      continue;
    const previous = first.get(id);
    if (!previous || Date.parse(previous.read_at) > Date.parse(r.read_at))
      first.set(id, { read_at: r.read_at, w, result: ft.normal_score });
  }
  let brier = 0;
  for (const r of first.values()) {
    const [h, a] = r.result,
      outcome = h > a ? 0 : h === a ? 1 : 2;
    brier += r.w.reduce(
      (s, x, i) => s + (x / 100 - Number(i === outcome)) ** 2,
      0,
    );
  }
  return {
    rows,
    skipped,
    finished: finals.size,
    evaluated: first.size,
    brier: first.size ? brier / first.size : null,
  };
}
