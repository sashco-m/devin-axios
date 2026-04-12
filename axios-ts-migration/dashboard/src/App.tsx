import { useStatus } from './hooks/useStatus'
import ProgressBar from './components/ProgressBar'
import StatCards from './components/StatCards'
import BatchTable from './components/BatchTable'

function OverallStatus({ hasActive }: { hasActive: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${
      hasActive
        ? 'bg-emerald-900/50 text-emerald-300'
        : 'bg-gray-800 text-gray-400'
    }`}>
      <span className={`w-2 h-2 rounded-full ${
        hasActive ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500'
      }`} />
      {hasActive ? 'Running' : 'Idle'}
    </span>
  )
}

export default function App() {
  const { data, error, secondsAgo, refresh } = useStatus()

  if (error && !data) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-2">Failed to connect</p>
          <p className="text-gray-500 text-sm">{error}</p>
          <button
            onClick={refresh}
            className="mt-4 px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm text-gray-300 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-gray-500">Loading...</div>
      </div>
    )
  }

  const hasActive = data.summary.in_flight > 0

  return (
    <div className="min-h-screen bg-gray-950 p-6 md:p-10">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-100">
              axios TypeScript Migration
            </h1>
            <OverallStatus hasActive={hasActive} />
          </div>
        </div>

        {/* Progress bar */}
        <ProgressBar summary={data.summary} />

        {/* Stat cards */}
        <StatCards summary={data.summary} />

        {/* Batch table */}
        <BatchTable batches={data.batches} />

        {/* Footer */}
        <div className="flex items-center justify-between mt-4 text-xs text-gray-600">
          <span>
            {error && <span className="text-amber-500 mr-2">Update failed: {error}</span>}
            Last updated: {secondsAgo}s ago
          </span>
          <button
            onClick={refresh}
            className="hover:text-gray-400 transition-colors cursor-pointer"
            title="Refresh now"
          >
            ↺ Refresh
          </button>
        </div>
      </div>
    </div>
  )
}
