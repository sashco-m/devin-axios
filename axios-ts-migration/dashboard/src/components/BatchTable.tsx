import type { BatchInfo } from '../types'

interface Props {
  batches: BatchInfo[]
}

function StatusBadge({ status }: { status: BatchInfo['status'] }) {
  const config = {
    done: { label: 'Done', bg: 'bg-emerald-900/50', text: 'text-emerald-300', dot: 'bg-emerald-400' },
    in_flight: { label: 'Active', bg: 'bg-amber-900/50', text: 'text-amber-300', dot: 'bg-amber-400' },
    pending: { label: 'Pending', bg: 'bg-gray-800', text: 'text-gray-400', dot: 'bg-gray-500' },
    failed: { label: 'Failed', bg: 'bg-red-900/50', text: 'text-red-300', dot: 'bg-red-400' },
  }
  const c = config[status]

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${c.bg} ${c.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot} ${status === 'in_flight' ? 'animate-pulse' : ''}`} />
      {c.label}
    </span>
  )
}

function PrLink({ url }: { url: string | null }) {
  if (!url) return <span className="text-gray-600">—</span>

  // Extract PR number from URL like https://github.com/.../pull/123
  const match = url.match(/\/pull\/(\d+)/)
  const label = match ? `#${match[1]}` : 'PR'

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-blue-400 hover:text-blue-300 hover:underline text-sm"
    >
      {label} ↗
    </a>
  )
}

export default function BatchTable({ batches }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-700/50">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-700/50 bg-gray-800/50">
            <th className="text-left py-3 px-4 font-medium text-gray-400">Directory</th>
            <th className="text-left py-3 px-4 font-medium text-gray-400">Status</th>
            <th className="text-left py-3 px-4 font-medium text-gray-400">Files</th>
            <th className="text-left py-3 px-4 font-medium text-gray-400">PR</th>
            <th className="text-left py-3 px-4 font-medium text-gray-400">tsc</th>
            <th className="text-left py-3 px-4 font-medium text-gray-400">any</th>
          </tr>
        </thead>
        <tbody>
          {batches.map((b) => {
            const filesDone = b.status === 'done' ? b.files.length : 0
            const isActive = b.status === 'in_flight'
            return (
              <tr
                key={b.directory}
                className={`border-b border-gray-800/50 transition-colors ${
                  isActive
                    ? 'bg-amber-950/10 animate-pulse'
                    : 'hover:bg-gray-800/30'
                }`}
              >
                <td className="py-3 px-4 font-mono text-gray-200">{b.directory}</td>
                <td className="py-3 px-4">
                  <StatusBadge status={b.status} />
                </td>
                <td className="py-3 px-4 font-mono text-gray-300">
                  {filesDone}/{b.files.length}
                </td>
                <td className="py-3 px-4">
                  <PrLink url={b.pr_url} />
                </td>
                <td className="py-3 px-4">
                  {b.tsc_passed === true && <span className="text-emerald-400">✓</span>}
                  {b.tsc_passed === false && <span className="text-red-400">✗</span>}
                  {b.tsc_passed === null && <span className="text-gray-600">—</span>}
                </td>
                <td className="py-3 px-4 font-mono text-gray-300">
                  {b.any_count !== null ? b.any_count : <span className="text-gray-600">—</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
