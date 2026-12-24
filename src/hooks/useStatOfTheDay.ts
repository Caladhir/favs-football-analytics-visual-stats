type Highlight = { teams: string; goals: number; date: string };
import { hasScore } from "../utils/reconcileScore";
// src/hooks/useStatOfTheDay.ts
import { useState, useEffect, useCallback, useRef } from "react";
import supabase from "../services/supabase";

export function useStatOfTheDay() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stat, setStat] = useState<Highlight | null>(null);

  const mountedRef = useRef(true);

  const fetchStat = useCallback(async () => {
    if (!mountedRef.current) return;

    try {
      setLoading(true);
      setError(null);

      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

      const { data, error: fetchError } = await supabase
        .from("matches")
        .select("home_team,away_team,home_score,away_score,start_time")
        .gte("start_time", sevenDaysAgo.toISOString())
        .eq("status", "finished")
        .order("start_time", { ascending: false })
        .limit(200);

      if (!mountedRef.current) return;

      if (fetchError) throw fetchError;

      let bestMatch: Highlight | null = null;
      (data || []).filter(hasScore).forEach((match) => {
        const totalGoals = match.home_score + match.away_score;
        if (!bestMatch || totalGoals > bestMatch.goals) {
          bestMatch = {
            teams: `${match.home_team} vs ${match.away_team}`,
            goals: totalGoals,
            date: match.start_time,
          };
        }
      });

      setStat(bestMatch);
    } catch (cause) {
      const err = cause instanceof Error ? cause : new Error(String(cause));
      if (!mountedRef.current) return;
      console.error("Error fetching stat of the day:", err);
      setError(err.message || "Failed to load stat");
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchStat();

    return () => {
      mountedRef.current = false;
    };
  }, [fetchStat]);

  return { stat, loading, error, refetch: fetchStat };
}
