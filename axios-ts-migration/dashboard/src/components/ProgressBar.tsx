import type { Summary } from '../types'

interface Props {
  summary: Summary
}

export default function ProgressBar({ summary }: Props) {
  const { done, total, percent_complete } = summary

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-gray-400">Overall Progress</span>
        <span className="text-sm font-mono text-gray-300">
          {done} / {total} files
        </span>
      </div>
      <div className="w-full bg-gray-800 rounded-full h-4 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-700 ease-out"
          style={{ width: `${percent_complete}%` }}
        />
      </div>
      <div className="text-right mt-1">
        <span className="text-lg font-bold text-blue-400">{percent_complete}%</span>
      </div>
    </div>
  )
}
