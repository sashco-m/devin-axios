export interface BatchInfo {
  directory: string
  status: 'pending' | 'in_flight' | 'done' | 'failed'
  files: string[]
  session_id: string | null
  pr_url: string | null
  branch: string | null
  base_branch: string | null
  tsc_passed: boolean | null
  tests_passed: boolean | null
  any_count: number | null
  started_at: string | null
  finished_at: string | null
  error: string | null
}

export interface Summary {
  total: number
  done: number
  in_flight: number
  pending: number
  failed: number
  percent_complete: number
}

export interface StatusResponse {
  summary: Summary
  batches: BatchInfo[]
}
