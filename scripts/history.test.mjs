import { test } from "node:test";
import assert from "node:assert/strict";
import { preview, results } from "../src/sport/batch.ts";
const e = {
  id: 123,
  status: { type: "finished", code: 100 },
  homeTeam: { name: "A" },
  awayTeam: { name: "B" },
  homeScore: { current: 0 },
  awayScore: { current: 0 },
  startTimestamp: 1700000000,
};
const [ft] = results([e], "2024-01-01T00:00:00Z");
const pre = {
  ...ft,
  phase: "pre",
  score: null,
  normal_score: null,
  read_at: "2023-01-01T00:00:00Z",
  sport: { w: [20, 60, 20] },
};
const check = (...rows) =>
  preview([{ schema: "sport.favs.v1", percentage_units: "0-100", rows }]);
test("no live results", () =>
  assert.equal(results([{ ...e, status: { type: "live" } }]).length, 0));
test("zero score and replay", () => assert.equal(check(ft, ft).rows.length, 1));
test("missing score is not a draw", () =>
  assert.equal(check({ ...ft, score: [null, 0] }).finished, 0));
test("conflicting results", () =>
  assert.throws(() => check(ft, { ...ft, score: [1, 0] })));
test("do not use post-kickoff predictions", () =>
  assert.equal(check(ft, { ...pre, read_at: ft.start_time }).evaluated, 0));
test("regulation score required", () =>
  assert.equal(check({ ...ft, normal_score: null }, pre).evaluated, 0));
test("earliest forecast only", () =>
  assert.ok(
    Math.abs(
      check(
        ft,
        { ...pre, read_at: "2023-02-01T00:00:00Z", sport: { w: [100, 0, 0] } },
        pre,
      ).brier - 0.24,
    ) < 1e-8,
  ));
test("bad packet", () => assert.throws(() => preview([{}])));
test("team mismatch", () =>
  assert.equal(check(ft, { ...pre, home_team: "C" }).evaluated, 0));

import { hasScore, reconcileSingle } from "../src/utils/reconcileScore.ts";
test("unknown scores cannot count as a draw", () => {
  assert.equal(hasScore({ home_score: null, away_score: null }), false);
  assert.equal(hasScore({ home_score: 0, away_score: 0 }), true);
  assert.equal(
    reconcileSingle({ home_score: null, away_score: null }, [])
      .display_home_score,
    null,
  );
});

test("reject malformed third-party score and probability payloads", () => {
  assert.equal(check({ ...pre, sport: { w: ["10", 40, 50] } }).skipped, 1);
  assert.equal(check({ ...ft, normal_score: [true, 0] }).skipped, 1);
  assert.throws(() => preview([null]));
});
test("preserve unknown Sport 7.1 fields without using them as forecasts", () => {
  const extra = { ...pre, player_matrix: { sample: 1 }, sport: null };
  const result = check(extra, ft);
  assert.deepEqual(result.rows[0].player_matrix, extra.player_matrix);
  assert.equal(result.evaluated, 0);
});
import { isUUID } from "../src/types/index.ts";
test("provider IDs are not internal UUIDs", () => {
  assert.equal(isUUID(123), false);
  assert.equal(isUUID("123"), false);
  assert.equal(isUUID("cbb7ad4c-9c44-4c43-a899-4697f2eca88c"), true);
});

import { request } from "../src/services/api.ts";
test("surface API errors without exposing response bodies", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("internal", { status: 503 }),
  );
  await assert.rejects(request("/prediction"), { message: "FAVS API 503" });
});

import { loadRanking } from "../src/services/rankings.ts";

test("no ranking source needs no external request", async (t) => {
  const request = t.mock.method(globalThis, "fetch", () => { throw Error(); });
  assert.equal(await loadRanking(), null);
  assert.equal(request.mock.callCount(), 0);
});

test("ranking handles forbidden, malformed, empty and offline responses", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => new Response(null, {status:403}));
  assert.equal(await loadRanking("/feed"), null);
  request.mock.mockImplementation(async () => Response.json({rankings:[{rowName:1}]}));
  assert.equal(await loadRanking("/feed"), null);
  request.mock.mockImplementation(async () => Response.json({rankings:[]}));
  assert.equal((await loadRanking("/feed")).size, 0);
  request.mock.mockImplementation(async () => { throw Error("offline"); });
  assert.equal(await loadRanking("/feed"), null);
});

test("ranking deduplicates aliases and limits coverage to first 150 rows", async (t) => {
  const rankings = Array(150).fill({team:{name:"São Paulo",slug:"sao-paulo"}});
  rankings.push({rowName:"Other"});
  t.mock.method(globalThis, "fetch", async () => Response.json({rankings}));
  assert.deepEqual(await loadRanking("/feed"), new Set(["sao paulo"]));
});
