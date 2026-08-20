import PlayerJersey from './PlayerJersey'

const GROUPS = [
  { key: 'Goalkeeper', label: 'Goalkeepers' },
  { key: 'Defender', label: 'Defenders' },
  { key: 'Midfielder', label: 'Midfielders' },
  { key: 'Forward', label: 'Forwards' },
]

export default function SquadListView({
  team,
  players,
  starterIds,
  positionCounts,
  onToggleStarter,
  onGoToFormation,
}) {
  const startersCount = starterIds.size

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-charlton-navy pb-28">
      <header className="flex items-center gap-3 bg-charlton-red px-4 py-4 shadow-md">
        {team?.badge && <img src={team.badge} alt="" className="h-10 w-10 object-contain" />}
        <div>
          <h1 className="text-lg font-extrabold uppercase tracking-wide text-white">
            {team?.name || 'Charlton Athletic'}
          </h1>
          <p className="text-xs text-white/80">Build your Starting XI</p>
        </div>
      </header>

      <div className="flex-1">
        {GROUPS.map(({ key, label }) => {
          const groupPlayers = players[key] || []
          const cap = positionCounts[key] || 0
          const selectedInGroup = groupPlayers.filter((p) => starterIds.has(p.id)).length

          return (
            <section key={key}>
              <div className="flex items-center justify-between bg-charlton-navy px-4 py-2 shadow-inner">
                <h2 className="text-sm font-bold uppercase tracking-widest text-white">{label}</h2>
                <span className="text-xs font-semibold text-gray-400">
                  {selectedInGroup}/{cap}
                </span>
              </div>
              <ul className="divide-y divide-white/5">
                {groupPlayers.map((player) => {
                  const isStarter = starterIds.has(player.id)
                  const atCap = !isStarter && selectedInGroup >= cap
                  return (
                    <li key={player.id}>
                      <button
                        type="button"
                        disabled={atCap}
                        onClick={() => onToggleStarter(player)}
                        className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                          isStarter ? 'bg-charlton-red/20' : atCap ? 'opacity-40' : 'hover:bg-white/5'
                        }`}
                      >
                        <PlayerJersey number={player.number} name="" variant="compact" selected={isStarter} />
                        <span className="flex-1 truncate text-sm font-medium text-white">{player.name}</span>
                        {isStarter && <span className="text-lg leading-none text-yellow-400">✓</span>}
                      </button>
                    </li>
                  )
                })}
                {groupPlayers.length === 0 && (
                  <li className="px-4 py-3 text-xs text-gray-500">No players in this position.</li>
                )}
              </ul>
            </section>
          )
        })}
      </div>

      <div className="fixed bottom-0 left-1/2 w-full max-w-md -translate-x-1/2 border-t border-white/10 bg-charlton-navy/95 px-4 py-3 backdrop-blur">
        <div className="mb-2 flex items-center justify-between text-sm text-white">
          <span className="font-semibold">{startersCount} of 11 selected</span>
        </div>
        <button
          type="button"
          disabled={startersCount !== 11}
          onClick={onGoToFormation}
          className="w-full rounded-lg bg-charlton-red py-3 text-center text-sm font-bold uppercase tracking-wide text-white shadow-md transition-opacity disabled:cursor-not-allowed disabled:opacity-30"
        >
          Next: Formation →
        </button>
      </div>
    </div>
  )
}
