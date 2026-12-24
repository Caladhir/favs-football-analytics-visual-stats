import type { MatchView as Match, MatchEvent } from "../types";
// src/utils/liveMatchFilters.ts - UNIFIED FILTERING LOGIC
import { normalizeStatus, validateLiveStatus } from "./matchStatusUtils";
import { LIVE_STALE_SEC, MAX_LIVE_AGE_HOURS } from "../services/live";

// 🔧 UNIFIED: Live statusi koji se smatraju "live"
const LIVE_STATUSES = new Set(["live", "ht", "inprogress", "halftime"]);

// 🔧 UNIFIED: Ova funkcija će biti IDENTIČNA logici u Python scraper-u
const isMatchTooOld = (startTime: string, maxAgeHours = MAX_LIVE_AGE_HOURS) => {
  try {
    const startTimestamp = new Date(startTime).getTime();
    if (!Number.isFinite(startTimestamp)) return true;

    const hoursElapsed = (Date.now() - startTimestamp) / (1000 * 60 * 60);
    return hoursElapsed > maxAgeHours;
  } catch {
    return true;
  }
};

// 🔧 UNIFIED: Identična logika kao u Python scraper-u
const isMatchStale = (match: Match, staleCutoffSec = LIVE_STALE_SEC) => {
  const status = normalizeStatus(match.status || match.status_type);

  // HT utakmice ne tretiramo kao stale (pauza)
  if (status === "ht") return false;

  if (!match.updated_at) return false; // Nema updated_at -> nije stale

  try {
    const lastUpdate = new Date(match.updated_at).getTime();
    if (!Number.isFinite(lastUpdate)) return false;

    const staleCutoffMs = staleCutoffSec * 1000;
    return Date.now() - lastUpdate > staleCutoffMs;
  } catch {
    return false;
  }
};

// 🚀 MAIN FUNCTION: Unified live match validation
export function getValidLiveMatchesUnified(
  matches: Match[],
  options: {
    maxAgeHours?: number;
    staleCutoffSec?: number;
    strict?: boolean;
    prioritizeUserFavorites?: boolean;
    favoriteTeams?: string[];
    favoriteLeagues?: string[];
    currentTime?: Date;
    debugMode?: boolean;
    cacheable?: boolean;
  } = {},
) {
  const {
    staleCutoffSec = LIVE_STALE_SEC,
    maxAgeHours = MAX_LIVE_AGE_HOURS,
    strict = true, // Dodano za kompatibilnost
  } = options;

  if (!Array.isArray(matches)) return [];

  console.log(`🔍 Filtering ${matches.length} matches (strict: ${strict})`);

  const bridged: Match[] = [];
  const validMatches = matches.filter((match) => {
    // 1. Primijeni validateLiveStatus (koji sada može bridge-at upcoming -> live oko kick-offa)
    const computed = validateLiveStatus(match);
    if (
      computed === "live" &&
      normalizeStatus(match.status || match.status_type) === "upcoming"
    ) {
      bridged.push(match);
    }
    const isLiveStatus = LIVE_STATUSES.has(computed);
    if (!isLiveStatus) return false;

    // 2. Provjeri age (isto kao scraper)
    if (isMatchTooOld(match.start_time, maxAgeHours)) {
      console.log(`❌ Too old: ${match.home_team} vs ${match.away_team}`);
      return false;
    }

    // 3. Provjeri staleness (samo u strict mode)
    if (strict && isMatchStale(match, staleCutoffSec)) {
      console.log(`❌ Stale: ${match.home_team} vs ${match.away_team}`);
      return false;
    }

    return true;
  });

  console.log(
    `✅ Valid live matches: ${validMatches.length}/${matches.length}`,
  );
  if (bridged.length && import.meta.env.DEV) {
    console.log(
      `🕐 Kickoff-bridged matches (${bridged.length}):`,
      bridged.slice(0, 10).map((m) => `${m.home_team} vs ${m.away_team}`),
    );
  }

  // 🔧 DEBUG: Prikaži breakdown po ligama
  if (import.meta.env.DEV && validMatches.length > 0) {
    const leagueBreakdown = validMatches.reduce<Record<string, number>>(
      (acc, match) => {
        const league = match.competition || "Unknown";
        acc[league] = (acc[league] || 0) + 1;
        return acc;
      },
      {},
    );

    console.log("🏆 Live matches by league:", leagueBreakdown);
  }

  return validMatches;
}

// 🔧 COMPATIBILITY: Stari API-ji
export function getValidLiveMatches(matches: Match[]) {
  return getValidLiveMatchesUnified(matches, {
    staleCutoffSec: LIVE_STALE_SEC,
    maxAgeHours: MAX_LIVE_AGE_HOURS,
    strict: true,
  });
}

export function getValidLiveMatchesStrict(
  matches: Match[],
  opts: {
    maxAgeHours?: number;
    staleCutoffSec?: number;
    strict?: boolean;
  } = {},
) {
  return getValidLiveMatchesUnified(matches, {
    ...opts,
    strict: true,
  });
}

// 🚀 NOVO: Relaxed verzija za debug/test
export function getValidLiveMatchesRelaxed(
  matches: Match[],
  opts: {
    maxAgeHours?: number;
    staleCutoffSec?: number;
    strict?: boolean;
  } = {},
) {
  return getValidLiveMatchesUnified(matches, {
    staleCutoffSec: 600, // 10 minuta umjesto 5
    maxAgeHours: 6, // 6 sati umjesto 3
    strict: false,
    ...opts,
  });
}

// � AUTO FALLBACK: prvo strict, a ako dobije 0 a postoji barem 1 kandidat sa live statusom, probaj relaxed
export function getLiveWithFallback(matches: Match[]) {
  const strict = getValidLiveMatchesStrict(matches);
  if (strict.length > 0) {
    return { list: strict, mode: "strict" };
  }
  // Kandidati koji imaju live status (bez dodatnih filtera) – da znamo ima li smisla fallback
  const anyLiveStatus = (matches || []).filter((m) =>
    ["live", "ht", "inprogress", "halftime"].includes(
      (m.status || m.status_type || "").toLowerCase(),
    ),
  );
  if (anyLiveStatus.length === 0) {
    return { list: strict, mode: "strict" };
  }
  const relaxed = getValidLiveMatchesRelaxed(matches);
  if (relaxed.length > 0) {
    console.warn(
      `⚠️ Live fallback activated: strict=0, relaxed=${relaxed.length} (candidates=${anyLiveStatus.length})`,
    );
    return { list: relaxed, mode: "relaxed" };
  }
  return { list: strict, mode: "strict" };
}

// �🔧 UTILITY: Compare different filters
export function compareFilters(matches: Match[]) {
  const strict = getValidLiveMatchesStrict(matches);
  const relaxed = getValidLiveMatchesRelaxed(matches);
  const all = matches.filter((m) =>
    LIVE_STATUSES.has(normalizeStatus(m.status || m.status_type)),
  );

  console.group("🔍 Filter Comparison");
  console.log(`📊 All live status: ${all.length}`);
  console.log(`📊 Strict filter: ${strict.length}`);
  console.log(`📊 Relaxed filter: ${relaxed.length}`);

  const onlyInRelaxed = relaxed.filter(
    (m) => !strict.find((s) => s.id === m.id),
  );
  if (onlyInRelaxed.length > 0) {
    console.log(`⚠️ Only in relaxed (${onlyInRelaxed.length}):`);
    onlyInRelaxed.forEach((m) => {
      console.log(`  - ${m.home_team} vs ${m.away_team} (${m.status})`);
    });
  }
  console.groupEnd();

  return { strict, relaxed, all };
}
