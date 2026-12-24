// src/features/live_matches/LiveMatchesHeader.tsx - REDESIGNED WITH MODERN STYLING
export default function LiveMatchesHeader({
  matchCount,
  backgroundRefreshing,
  lastRefreshed,
  isRealtimeActive,
}: {
  matchCount: number;
  backgroundRefreshing: boolean;
  lastRefreshed: number | null;
  isRealtimeActive: boolean;
}) {
  const formatLastRefreshed = (timestamp: number | null) => {
    if (!timestamp) return null;
    const now = new Date();
    const diff = Math.floor((now.getTime() - timestamp) / 1000);

    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    return `${Math.floor(diff / 3600)}h ago`;
  };

  return (
    <div className="relative">
      {/* Real-time status */}
      {isRealtimeActive && (
        <div className="flex justify-center mt-3">
          <div className="bg-gradient-to-r from-green-600/20 via-green-500/30 to-green-600/20 backdrop-blur-sm border border-green-500/20 text-green-300 px-4 py-2 rounded-xl text-sm flex items-center gap-2">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            Real-time updates active
          </div>
        </div>
      )}
    </div>
  );
}
