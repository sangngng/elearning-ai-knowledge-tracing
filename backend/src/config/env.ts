import dotenv from 'dotenv'

dotenv.config()

const required = (name: string, fallback?: string) => {
  const value = process.env[name] ?? fallback
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

export const env = {
  port: Number(process.env.PORT ?? 8080),
  // Default: the Next.js dev server (3000) and the UI test server (frontend/tests, 3010).
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:3000,http://localhost:3010')
    .split(',').map((origin) => origin.trim()).filter(Boolean),
  databaseUrl: required('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/elearning'),
  jwtSecret: required('JWT_SECRET'),
  aiServiceUrl: (process.env.AI_SERVICE_URL ?? 'http://localhost:8000').replace(/\/$/, ''),
  aiServiceToken: process.env.AI_SERVICE_TOKEN ?? '',
  aiServiceTimeoutMs: Number(process.env.AI_SERVICE_TIMEOUT_MS ?? 180_000),
}

if (!Number.isInteger(env.aiServiceTimeoutMs) || env.aiServiceTimeoutMs < 1_000 || env.aiServiceTimeoutMs > 300_000) {
  throw new Error('AI_SERVICE_TIMEOUT_MS must be an integer from 1000 to 300000')
}
