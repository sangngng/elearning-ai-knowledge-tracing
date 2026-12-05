#!/usr/bin/env node
// Uploads the CO2003 lecture materials to the sessions of the demo class through the REST API,
// following docs/materials/CO2003/manifest.json. Files already attached to a session are skipped,
// so the script can be run again safely.
//
// Usage (the back end must be running and the demo data loaded):
//   node scripts/load_materials.mjs [--api http://localhost:8080] [--dir materials/CO2003]
//                                   [--email a.nguyen@hcmut.edu.vn] [--password Demo@2026] [--class-code CC01]
import { readFile, access } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, value, index, all) => {
  if (value.startsWith('--')) acc.push([value.slice(2), all[index + 1]])
  return acc
}, []))
const api = (args.api ?? process.env.API_URL ?? 'http://localhost:8080').replace(/\/$/, '')
const dir = path.resolve(root, args.dir ?? 'materials/CO2003')
const email = args.email ?? 'a.nguyen@hcmut.edu.vn'
const password = args.password ?? 'Demo@2026'
const manifest = JSON.parse(await readFile(path.join(root, 'docs/materials/CO2003/manifest.json'), 'utf8'))

async function call(method, url, token, body) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {}
  let payload = body
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  const response = await fetch(`${api}${url}`, { method, headers, body: payload })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(`${method} ${url} failed (${response.status}): ${data.error ?? response.statusText}`)
  return data
}

async function locate(file) {
  const candidates = [path.join(dir, file.file)]
  if (file.in_repo) candidates.push(path.join(root, file.in_repo))
  for (const candidate of candidates) {
    try { await access(candidate); return candidate } catch { /* try next */ }
  }
  return null
}

const login = await call('POST', '/api/auth/login', null, { email, password })
const token = login.token
const { classes } = await call('GET', '/api/classes', token)
const target = classes.find((c) => (args['class-code'] ? c.class_code === args['class-code'] : `${c.course_title}`.includes(manifest.course_code)))
  ?? classes[0]
if (!target) throw new Error('The account teaches no class; load the demo data first.')
const { sessions } = await call('GET', `/api/classes/${target.class_id}/sessions`, token)
console.log(`Class ${target.class_code} (${target.course_title}): ${sessions.length} sessions`)

let uploaded = 0, skipped = 0, missing = 0
for (const session of sessions.sort((a, b) => a.session_number - b.session_number)) {
  const keys = manifest.sessions[String(session.session_number)] ?? []
  if (!keys.length) continue
  const { materials } = await call('GET', `/api/sessions/${session.id}/materials`, token)
  const existing = new Set(materials.map((m) => m.original_filename))
  for (const key of keys) {
    const file = manifest.files[key]
    if (existing.has(file.file)) { skipped++; continue }
    const filePath = await locate(file)
    if (!filePath) { console.warn(`  Session ${session.session_number}: missing ${file.file}`); missing++; continue }
    const form = new FormData()
    form.append('title', file.title)
    form.append('file', new Blob([await readFile(filePath)], { type: 'application/pdf' }), file.file)
    await call('POST', `/api/sessions/${session.id}/materials`, token, form)
    console.log(`  Session ${session.session_number}: ${file.title}`)
    uploaded++
  }
}
console.log(`Done: ${uploaded} uploaded, ${skipped} already present, ${missing} missing.`)
if (missing) process.exitCode = 1
