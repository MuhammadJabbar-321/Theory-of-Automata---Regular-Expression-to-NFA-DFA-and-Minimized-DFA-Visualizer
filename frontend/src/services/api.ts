import type { ConvertResult, ProjectInfo, SimulationResult } from '../types/api'

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? ''

/** Error with the structured information the backend sends ({"error": {type, message, position, length}}). */
export class ApiError extends Error {
  type: string
  position?: number | null
  length?: number

  constructor(message: string, type = 'error', position?: number | null, length?: number) {
    super(message)
    this.type = type
    this.position = position
    this.length = length
  }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
  let response: Response
  try {
    response = await fetch(`${BASE}${path}`, init)
  } catch {
    throw new ApiError(
      'Cannot reach the backend. Start it with "uvicorn app.main:app --reload" (see README) and try again.',
      'network',
    )
  }
  if (!response.ok) {
    let body: { error?: { type: string; message: string; position?: number | null; length?: number } } = {}
    try {
      body = await response.json()
    } catch {
      /* not JSON */
    }
    const err = body.error
    throw new ApiError(err?.message ?? `Server returned ${response.status}`, err?.type, err?.position, err?.length)
  }
  return response
}

function post(path: string, payload: unknown): Promise<Response> {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export const api = {
  async project(): Promise<ProjectInfo> {
    return (await request('/api/project')).json()
  },
  /** The whole pipeline result for the project's fixed regular expression. */
  async automata(): Promise<ConvertResult> {
    return (await request('/api/automata')).json()
  },
  /** Search bar: the backend accepts only the project's expression. */
  async check(expression: string): Promise<string> {
    return (await (await post('/api/check', { expression })).json()).expression
  },
  async simulate(strings: string[]): Promise<SimulationResult[]> {
    const body = await (await post('/api/simulate', { strings })).json()
    return body.results
  },
  async report(strings: string[]): Promise<Blob> {
    return (await post('/api/report', { strings })).blob()
  },
}
