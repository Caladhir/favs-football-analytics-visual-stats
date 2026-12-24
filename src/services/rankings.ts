function isRanking(data: unknown): data is {
  rankings: { team?: { slug?: string; name?: string }; rowName?: string }[];
} {
  return (
    typeof data === "object" &&
    data !== null &&
    "rankings" in data &&
    Array.isArray(data.rankings) &&
    data.rankings.every(
      (r) =>
        r &&
        typeof r === "object" &&
        [r.team?.slug, r.team?.name, r.rowName].every(
          (v) => v == null || typeof v === "string",
        ),
    )
  );
}
// Helper: normalize strings for comparison
export const normalize = (s: string | null) =>
  String(s || "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, "")
    .trim();

export async function loadRanking(url?: string): Promise<Set<string> | null> {
  if (!url?.trim()) return null;
  try {
    const response = await fetch(url, {
      credentials: "omit",
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (!isRanking(data)) return null;
    const teams = new Set<string>();
    for (const entry of data.rankings.slice(0, 150)) {
      for (const name of [
        entry.team?.name,
        entry.team?.slug?.replaceAll("-", " "),
        entry.rowName,
      ]) {
        if (name && normalize(name)) teams.add(normalize(name));
      }
    }
    return teams;
  } catch {
    return null;
  }
}
