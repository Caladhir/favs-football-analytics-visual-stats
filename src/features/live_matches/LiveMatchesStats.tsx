// src/features/live_matches/LiveMatchesStats.tsx - REDESIGNED WITH MODERN STYLING
export default function LiveMatchesStats({
  total,
  topLeagues,
  backgroundRefreshing,
}: {
  favorites?: number;
  total: number;
  topLeagues: number;
  backgroundRefreshing: boolean;
}) {
  return (
    <div className="text-center mb-6">
      {/* Enhanced Stats Row */}
      <div className="flex flex-wrap justify-center items-center gap-3 mb-4">
        {/* Top leagues */}
        {topLeagues > 0 && (
          <div className="bg-gradient-to-r from-yellow-600/80 to-yellow-700/80 backdrop-blur-sm text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-lg border border-yellow-500/30 flex items-center gap-2">
            <span>⭐</span>
            {topLeagues} Top League{topLeagues === 1 ? "" : "s"}
          </div>
        )}
      </div>
    </div>
  );
}
