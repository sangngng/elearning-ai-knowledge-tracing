import { env } from '../config/env'

export class AiServiceError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'AiServiceError'
  }
}

export async function aiServiceRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('content-type', 'application/json')
  if (env.aiServiceToken) headers.set('X-Internal-Token', env.aiServiceToken)

  let response: Response
  try {
    response = await fetch(`${env.aiServiceUrl}${path}`, {
      ...init,
      headers,
      signal: init.signal ?? AbortSignal.timeout(env.aiServiceTimeoutMs),
    })
  } catch (error) {
    throw new AiServiceError(error instanceof Error ? `AI service is unavailable: ${error.message}` : 'AI service is unavailable', 503)
  }

  if (!response.ok) {
    let detail = ''
    try {
      const body = await response.json() as { detail?: unknown; error?: unknown }
      const message = body.detail ?? body.error
      if (typeof message === 'string') detail = message.slice(0, 400)
    } catch { /* The status still gives the caller a useful error. */ }
    const status = response.status === 503 || response.status >= 500 ? 503 : response.status
    throw new AiServiceError(detail || `AI service returned HTTP ${response.status}`, status)
  }

  try { return await response.json() as T } catch (error) {
    throw new AiServiceError(error instanceof Error ? `AI service returned an invalid response: ${error.message}` : 'AI service returned an invalid response', 502)
  }
}

export async function ingestMaterialInAiService(materialId: string) {
  return aiServiceRequest<{ material_id: string; chunks: number }>(
    `/v1/materials/${encodeURIComponent(materialId)}/ingest`,
    { method: 'POST' },
  )
}
