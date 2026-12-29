// Stores the shared trip as one JSON document in Redis. Phones merge; this only guards and saves.
import { createHash, timingSafeEqual } from 'node:crypto'

const KEY = 'sa27:trip'
const MAX_BYTES = 1_000_000
// Saves only if nobody else saved since this phone last read.
const SAVE = `local now = redis.call('GET', KEYS[1])
local rev = now and cjson.decode(now).rev or 0
if rev ~= tonumber(ARGV[1]) then return 0 end
redis.call('SET', KEYS[1], ARGV[2])
return 1`

const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const digest = (text) => createHash('sha256').update(text).digest()

async function redis(...command) {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
  const res = await fetch(url, {
    method: 'POST', headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(command), signal: AbortSignal.timeout(8000),
  })
  const body = await res.json()
  if (!res.ok || body.error) throw new Error(`Redis answered ${res.status}: ${body.error}`)
  return body.result
}

/** Returns a refusal, or null when the caller knows the trip code. */
function refuse(request) {
  const code = process.env.TRIP_CODE ?? ''
  const hasStore = (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
    || (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)
  if (!hasStore) return reply(503, { error: 'The database is not connected in Vercel yet.' })
  // The address is public, so a short code could be guessed.
  if (code.length < 12) return reply(503, { error: 'Set TRIP_CODE in Vercel, at least 12 characters long.' })
  const sent = request.headers.get('authorization') ?? ''
  if (!timingSafeEqual(digest(sent), digest(`Bearer ${encodeURIComponent(code)}`))) return reply(401, { error: 'Wrong trip code.' })
  return null
}

async function guarded(request, work) {
  const refused = refuse(request)
  if (refused) return refused
  try {
    return await work()
  } catch (error) {
    console.error(error)
    return reply(502, { error: 'The database did not answer.' })
  }
}

export const GET = (request) => guarded(request, async () => {
  const saved = await redis('GET', KEY)
  return reply(200, saved ? JSON.parse(saved) : { rev: 0, trip: null })
})

export const PUT = (request) => guarded(request, async () => {
  const text = await request.text()
  if (text.length > MAX_BYTES) return reply(413, { error: 'The trip is too large.' })
  let body
  try { body = JSON.parse(text) } catch { return reply(400, { error: 'Not JSON.' }) }
  if (!Number.isSafeInteger(body?.rev) || body.trip?.v !== 1) return reply(400, { error: 'Not a trip.' })
  const saved = await redis('EVAL', SAVE, '1', KEY, String(body.rev), JSON.stringify({ rev: body.rev + 1, trip: body.trip }))
  return saved === 1 ? reply(200, { rev: body.rev + 1 }) : reply(409, { error: 'Someone else saved first.' })
})
