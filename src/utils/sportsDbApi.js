import fallbackSquad from '../data/fallbackSquad.json'

const API_BASE = 'https://www.thesportsdb.com/api/v1/json/123'
const CACHE_KEY = 'charlton-squad-cache'
const CACHE_TTL_MS = 24 * 60 * 60 * 1000 // 24 hours
const MIN_SQUAD_SIZE = 16

const POSITION_RULES = [
  { bucket: 'Goalkeeper', keywords: ['goalkeeper', 'keeper', 'gk'] },
  { bucket: 'Defender', keywords: ['back', 'defender', 'defence', 'defense', 'sweeper', 'cb', 'lb', 'rb'] },
  { bucket: 'Forward', keywords: ['forward', 'striker', 'winger', 'wing', 'attacker', 'attack', 'cf', 'st'] },
  { bucket: 'Midfielder', keywords: ['midfielder', 'midfield', 'mf', 'cm', 'dm', 'am'] },
]

export function normalizePosition(rawPosition) {
  const value = (rawPosition || '').toLowerCase().trim()
  if (!value) return 'Midfielder'
  for (const rule of POSITION_RULES) {
    if (rule.keywords.some((keyword) => value.includes(keyword))) {
      return rule.bucket
    }
  }
  return 'Midfielder'
}

function normalizePlayer(raw) {
  const number = Number.parseInt(raw.strNumber, 10)
  return {
    id: raw.idPlayer,
    name: raw.strPlayer,
    position: normalizePosition(raw.strPosition),
    number: Number.isFinite(number) ? number : null,
    nationality: raw.strNationality || null,
    photo: raw.strCutout || raw.strThumb || null,
    dateBorn: raw.dateBorn || null,
  }
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.players) || !parsed.timestamp) return null
    return parsed
  } catch {
    return null
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ ...data, timestamp: Date.now() }))
  } catch {
    // localStorage unavailable (private mode, quota) — safe to ignore, cache is best-effort
  }
}

function buildFallback() {
  return {
    team: fallbackSquad.team,
    players: fallbackSquad.players,
    source: 'fallback',
  }
}

async function fetchFromApi() {
  const teamRes = await fetch(`${API_BASE}/searchteams.php?t=Charlton_Athletic&s=Soccer`)
  if (!teamRes.ok) throw new Error(`Team lookup failed: ${teamRes.status}`)
  const teamJson = await teamRes.json()
  const team = teamJson?.teams?.[0]
  if (!team?.idTeam) throw new Error('Charlton Athletic team not found')

  const squadRes = await fetch(`${API_BASE}/lookup_all_players.php?id=${team.idTeam}`)
  if (!squadRes.ok) throw new Error(`Squad lookup failed: ${squadRes.status}`)
  const squadJson = await squadRes.json()
  const rawPlayers = squadJson?.player || []
  const players = rawPlayers.map(normalizePlayer).filter((p) => p.name)

  if (players.length < MIN_SQUAD_SIZE) {
    throw new Error(`Squad too thin (${players.length} players)`)
  }

  return {
    team: { id: team.idTeam, name: team.strTeam, badge: team.strTeamBadge || null },
    players,
    source: 'api',
  }
}

export async function getSquad({ forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const cached = readCache()
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached
    }
  }

  try {
    const fresh = await fetchFromApi()
    writeCache(fresh)
    return fresh
  } catch {
    const cached = readCache()
    if (cached) return cached
    const fallback = buildFallback()
    writeCache(fallback)
    return fallback
  }
}
