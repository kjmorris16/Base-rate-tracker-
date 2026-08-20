import { useEffect, useMemo, useState } from 'react'
import SquadListView from './components/SquadListView'
import FormationView from './components/FormationView'
import SavedLineupsView from './components/SavedLineupsView'
import { getSquad } from './utils/sportsDbApi'
import { getPositionCounts } from './utils/formationLayout'

const LINEUPS_KEY = 'charlton-saved-lineups'
const DEFAULT_FORMATION = '4-4-2'
const GROUP_KEYS = ['Goalkeeper', 'Defender', 'Midfielder', 'Forward']

function readSavedLineups() {
  try {
    const raw = localStorage.getItem(LINEUPS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function reconcileStarters(starterIds, playersById, positionCounts) {
  const byGroup = {}
  starterIds.forEach((id) => {
    const p = playersById[id]
    if (!p) return
    ;(byGroup[p.position] ||= []).push(p)
  })
  const kept = new Set()
  Object.entries(byGroup).forEach(([group, list]) => {
    const cap = positionCounts[group] || 0
    list.sort((a, b) => (a.number ?? 99) - (b.number ?? 99))
    list.slice(0, cap).forEach((p) => kept.add(p.id))
  })
  return kept
}

export default function App() {
  const [view, setView] = useState('squad')
  const [squad, setSquad] = useState({ loading: true, team: null, players: [], error: null })
  const [formation, setFormation] = useState(DEFAULT_FORMATION)
  const [starterIds, setStarterIds] = useState(new Set())
  const [savedLineups, setSavedLineups] = useState(readSavedLineups)

  useEffect(() => {
    let cancelled = false
    getSquad().then((result) => {
      if (cancelled) return
      setSquad({ loading: false, team: result.team, players: result.players, error: null })
    })
    return () => {
      cancelled = true
    }
  }, [])

  const playersById = useMemo(() => {
    const map = {}
    squad.players.forEach((p) => {
      map[p.id] = p
    })
    return map
  }, [squad.players])

  const groupedPlayers = useMemo(() => {
    const groups = { Goalkeeper: [], Defender: [], Midfielder: [], Forward: [] }
    squad.players.forEach((p) => {
      if (groups[p.position]) groups[p.position].push(p)
    })
    GROUP_KEYS.forEach((g) => groups[g].sort((a, b) => (a.number ?? 99) - (b.number ?? 99)))
    return groups
  }, [squad.players])

  const positionCounts = useMemo(() => getPositionCounts(formation), [formation])

  const toggleStarter = (player) => {
    setStarterIds((prev) => {
      const next = new Set(prev)
      if (next.has(player.id)) {
        next.delete(player.id)
        return next
      }
      const cap = positionCounts[player.position] || 0
      const selectedInGroup = squad.players.filter((p) => p.position === player.position && prev.has(p.id)).length
      if (selectedInGroup >= cap) return prev
      next.add(player.id)
      return next
    })
  }

  const handleFormationChange = (newFormation) => {
    const newCounts = getPositionCounts(newFormation)
    setFormation(newFormation)
    setStarterIds((prev) => reconcileStarters(prev, playersById, newCounts))
  }

  const persistLineups = (lineups) => {
    setSavedLineups(lineups)
    try {
      localStorage.setItem(LINEUPS_KEY, JSON.stringify(lineups))
    } catch {
      // best-effort persistence — ignore quota/private-mode errors
    }
  }

  const handleSaveLineup = (name) => {
    const starters = Array.from(starterIds)
      .map((playerId) => {
        const player = playersById[playerId]
        return player ? { playerId, slotGroup: player.position } : null
      })
      .filter(Boolean)

    const lineup = {
      id: `lineup-${Date.now()}`,
      name,
      formation,
      starters,
      savedAt: Date.now(),
    }
    persistLineups([lineup, ...savedLineups])
  }

  const handleLoadLineup = (lineup) => {
    setFormation(lineup.formation)
    setStarterIds(new Set(lineup.starters.map((s) => s.playerId)))
    setView('formation')
  }

  const handleDeleteLineup = (id) => {
    persistLineups(savedLineups.filter((l) => l.id !== id))
  }

  if (squad.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-charlton-navy">
        <p className="text-sm font-semibold uppercase tracking-wide text-white/70">Loading squad…</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-charlton-navy">
      <nav className="mx-auto flex max-w-md justify-center gap-2 bg-black/30 px-4 py-2">
        {[
          { key: 'squad', label: 'Squad' },
          { key: 'formation', label: 'Formation' },
          { key: 'saved', label: 'Saved' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setView(tab.key)}
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide transition-colors ${
              view === tab.key ? 'bg-charlton-red text-white' : 'text-white/50 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {view === 'squad' && (
        <SquadListView
          team={squad.team}
          players={groupedPlayers}
          starterIds={starterIds}
          positionCounts={positionCounts}
          onToggleStarter={toggleStarter}
          onGoToFormation={() => setView('formation')}
        />
      )}

      {view === 'formation' && (
        <FormationView
          team={squad.team}
          playersById={playersById}
          allPlayers={squad.players}
          starterIds={starterIds}
          formation={formation}
          onFormationChange={handleFormationChange}
          onBack={() => setView('squad')}
          onSaveLineup={handleSaveLineup}
        />
      )}

      {view === 'saved' && (
        <SavedLineupsView
          lineups={savedLineups}
          onLoad={handleLoadLineup}
          onDelete={handleDeleteLineup}
          onBack={() => setView('squad')}
        />
      )}
    </div>
  )
}
