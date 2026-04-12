import type { Summary } from '../types'

interface Props {
  summary: Summary
}

interface CardProps {
  label: string
  value: number
  color: string
  bgColor: string
}

function Card({ label, value, color, bgColor }: CardProps) {
  return (
    <div className={`rounded-xl p-4 ${bgColor} border border-gray-700/50`}>
      <div className={`text-3xl font-bold ${color}`}>{value}</div>
      <div className="text-sm text-gray-400 mt-1">{label}</div>
    </div>
  )
}

export default function StatCards({ summary }: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <Card label="Done" value={summary.done} color="text-emerald-400" bgColor="bg-emerald-950/30" />
      <Card label="Active" value={summary.in_flight} color="text-amber-400" bgColor="bg-amber-950/30" />
      <Card label="Queue" value={summary.pending} color="text-gray-400" bgColor="bg-gray-800/50" />
      <Card label="Failed" value={summary.failed} color="text-red-400" bgColor="bg-red-950/30" />
    </div>
  )
}
