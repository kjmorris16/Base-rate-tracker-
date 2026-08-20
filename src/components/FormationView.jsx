import { useMemo, useState } from 'react'
import PlayerJersey from './PlayerJersey'
import { getSlotPositions, FORMATIONS } from '../utils/formationLayout'

function PitchBackground() {
  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, var(--color-pitch-a) 0, var(--color-pitch-a) 12.5%, var(--color-pitch-b) 12.5%, var(--color-pitch-b) 25%)',
        }}
      />
      <div className="absolute inset-0 border-2 border-white/70" />
      <div className="absolute inset-x-0 top-1/2 h-px bg-white/70" />
      <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/70" />
      <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70" />
      <div className="absolute left-1/2 top-0 h-[14%] w-[62%] -translate-x-1/2 border-2 border-t-0 border-white/70" />
      <div className="absolute left-1/2 top-0 h-[6%] w-[32%] -translate-x-1/2 border-2 border-t-0 border-white/70" />
      <div className="absolute bottom-0 left-1/2 h-[14%] w-[62%] -translate-x-1/2 border-2 border-b-0 border-white/70" />
      <div className="absolute bottom-0 left-1/2 h-[6%] w-[32%] -translate-x-1/2 border-2 border-b-0 border-white/70" />
    </div>
  )
}

export default function FormationView({
  team,
  playersById,
  allPlayers,
  starterIds,
  formation,
  onFormationChange,
  onBack,
  onSaveLineup,
}) {
  const [saveOpen, setSaveOpen] = useState(false)
  const [lineupName, setLineupName] = useState('')
  const [savedMessage, setSavedMessage] = useState('')

  const slots = useMemo(() => getSlotPositions(formation), [formation])

  const startersByGroup = useMemo(() => {
    const map = {}
    starterIds.forEach((id) => {
      const p = playersById[id]
      if (!p) return
      ;(map[p.position] ||= []).push(p)
    })
    Object.values(map).forEach((list) => list.sort((a, b) => (a.number ?? 99) - (b.number ?? 99)))
    return map
  }, [starterIds, playersById])

  const reservesByGroup = useMemo(() => {
    const map = {}
    allPlayers.forEach((p) => {
      if (starterIds.has(p.id)) return
      ;(map[p.position] ||= []).push(p)
    })
    Object.values(map).forEach((list) => list.sort((a, b) => (a.number ?? 99) - (b.number ?? 99)))
    return map
  }, [allPlayers, starterIds])

  const groupCursor = {}
  const placedSlots = slots.map((slot) => {
    const idx = groupCursor[slot.group] || 0
    const player = (startersByGroup[slot.group] || [])[idx]
    groupCursor[slot.group] = idx + 1
    const reserves = (reservesByGroup[slot.group] || []).slice(0, 2)
    return { ...slot, player, reserves }
  })

  const handleSaveConfirm = () => {
    const name = lineupName.trim() || `${formation} — ${new Date().toLocaleDateString()}`
    onSaveLineup(name)
    setSaveOpen(false)
    setLineupName('')
    setSavedMessage(`Saved "${name}"`)
    setTimeout(() => setSavedMessage(''), 2500)
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-charlton-navy pb-28">
      <header className="flex items-center gap-3 bg-charlton-red px-4 py-4 shadow-md">
        <button type="button" onClick={onBack} className="text-xl text-white" aria-label="Back to squad">
          ←
        </button>
        {team?.badge && <img src={team.badge} alt="" className="h-9 w-9 object-contain" />}
        <div>
          <h1 className="text-base font-extrabold uppercase tracking-wide text-white">Starting XI</h1>
          <p className="text-xs text-white/80">{team?.name || 'Charlton Athletic'}</p>
        </div>
      </header>

      <div className="flex gap-1.5 overflow-x-auto bg-charlton-maroon px-3 py-2">
        {FORMATIONS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => onFormationChange(f)}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
              f === formation ? 'bg-yellow-400 text-charlton-navy' : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="relative mx-3 mt-3 aspect-2/3 overflow-hidden rounded-lg border-2 border-white/20 shadow-xl">
        <PitchBackground />
        {placedSlots.map((slot) => (
          <div
            key={slot.slotId}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
          >
            {slot.player ? (
              <PlayerJersey number={slot.player.number} name={slot.player.name} reserves={slot.reserves} />
            ) : (
              <div className="flex w-16 flex-col items-center gap-0.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-dashed border-white/40 text-white/50">
                  +
                </div>
                <span className="text-center text-[9px] uppercase text-white/40">{slot.group}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="fixed bottom-0 left-1/2 w-full max-w-md -translate-x-1/2 border-t border-white/10 bg-charlton-navy/95 px-4 py-3 backdrop-blur">
        {savedMessage && <p className="mb-2 text-center text-xs font-semibold text-yellow-400">{savedMessage}</p>}
        {saveOpen ? (
          <div className="flex gap-2">
            <input
              autoFocus
              value={lineupName}
              onChange={(e) => setLineupName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveConfirm()}
              placeholder="Lineup name"
              className="flex-1 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder-white/40 outline-none focus:border-yellow-400"
            />
            <button
              type="button"
              onClick={handleSaveConfirm}
              className="rounded-lg bg-charlton-red px-4 py-2 text-sm font-bold uppercase text-white"
            >
              Save
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setSaveOpen(true)}
            className="w-full rounded-lg bg-charlton-red py-3 text-center text-sm font-bold uppercase tracking-wide text-white shadow-md"
          >
            Save Lineup
          </button>
        )}
      </div>
    </div>
  )
}
