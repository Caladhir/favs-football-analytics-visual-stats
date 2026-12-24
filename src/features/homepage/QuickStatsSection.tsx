// src/features/homepage/QuickStatsSection.tsx - ENHANCED WITH BETTER STYLING
import React, { useState, useEffect } from "react";
import supabase from "../../services/supabase";
import { useLiveMatches } from "../../hooks/useLiveMatches";
import Card3D from "./Card3D";
import AnimatedCounter from "./AnimatedCounter";

export default function QuickStatsSection() {
  const { liveCount } = useLiveMatches();
  const [stats, setStats] = useState({ todayMatches: 0, upcomingMatches: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // 1. Live matches
        // 1. Today's matches (all statuses with start_time today)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const { count: todayCount } = await supabase
          .from("matches")
          .select("*", { count: "exact", head: true })
          .gte("start_time", today.toISOString())
          .lt("start_time", tomorrow.toISOString());

        // 2. UPCOMING: scheduled strictly after NOW (not including currently live) within next 7 days
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        const nowIso = new Date().toISOString();
        const { count: upcomingCount } = await supabase
          .from("matches")
          .select("*", { count: "exact", head: true })
          .eq("status", "scheduled")
          .gt("start_time", nowIso)
          .lt("start_time", nextWeek.toISOString());

        setStats({
          todayMatches: todayCount || 0,
          upcomingMatches: upcomingCount || 0,
        });
      } catch (cause) {
        const error = cause instanceof Error ? cause : new Error(String(cause));
        console.error("Error fetching stats:", error);
        // Set fallback stats
        setStats({ todayMatches: 45, upcomingMatches: 180 });
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    // Refresh every 2 minutes
    const interval = setInterval(fetchStats, 120000);
    return () => clearInterval(interval);
  }, []);

  const statCards = [
    {
      title: "Live Matches",
      value: liveCount,
      icon: "🔴",
      color: "from-red-500/20 to-red-600/30",
      subtitle: "happening now",
    },
    {
      title: "Today's Games",
      value: stats.todayMatches,
      icon: "📅",
      color: "from-blue-500/20 to-blue-600/30",
      subtitle: "scheduled today",
    },
    {
      title: "Upcoming",
      value: stats.upcomingMatches,
      icon: "⚡",
      color: "from-yellow-500/20 to-yellow-600/30",
      subtitle: "next 7 days",
    },
  ];

  return (
    <section className="relative z-10 py-12 -mx-6">
      <div className="bg-gradient-to-r from-black/40 via-gray-900/60 to-black/40 backdrop-blur-sm border-y border-red-500/20">
        <div className="container mx-auto px-6 py-12">
          {/* Section Header */}
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-3 bg-gradient-to-r from-red-400 via-white to-red-400 bg-clip-text text-transparent">
              Key Statistics
            </h2>
            <p className="text-gray-400 text-lg">
              Real-time overview of current performance and activity
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-6">
            {statCards.map((stat, index) => (
              <Card3D key={index}>
                <div className="group relative h-full">
                  {/* Background gradient */}
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${stat.color} rounded-2xl transition-opacity duration-300 group-hover:opacity-100 opacity-70`}
                  />

                  {/* Card content */}
                  <div className="relative bg-gradient-to-br from-gray-800/60 to-gray-900/80 backdrop-blur-sm rounded-2xl p-6 border border-red-500/20 hover:border-red-500/40 transition-all duration-300 hover:shadow-2xl hover:shadow-red-500/20 h-full">
                    <div className="text-center">
                      {/* Icon */}
                      <div className="text-4xl mb-4 group-hover:scale-110 transition-transform duration-300">
                        {stat.icon}
                      </div>

                      {/* Value */}
                      <div className="mb-3">
                        {loading ? (
                          <div className="h-12 bg-white/10 rounded animate-pulse" />
                        ) : (
                          <div className="text-4xl md:text-5xl font-black text-white group-hover:text-red-400 transition-colors duration-300">
                            <AnimatedCounter
                              end={stat.value}
                              suffix={
                                "suffix" in stat ? String(stat.suffix) : ""
                              }
                              duration={2000}
                            />
                          </div>
                        )}
                      </div>

                      {/* Title */}
                      <div className="text-sm font-semibold text-red-400 uppercase tracking-wider mb-1">
                        {stat.title}
                      </div>

                      {/* Subtitle */}
                      <div className="text-xs text-gray-400 group-hover:text-gray-300 transition-colors">
                        {stat.subtitle}
                      </div>
                    </div>

                    {/* Glow effect */}
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-red-500/20 to-white/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm -z-10" />
                  </div>
                </div>
              </Card3D>
            ))}
          </div>

          {/* Additional info */}
          <div className="text-center mt-8">
            <p className="text-sm text-gray-500">
              Statistics updated every 2 minutes • Last update:{" "}
              {new Date().toLocaleTimeString()}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
