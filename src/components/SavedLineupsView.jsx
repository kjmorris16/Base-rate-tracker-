export default function SavedLineupsView({ lineups, onLoad, onDelete, onBack }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-charlton-navy">
      <header className="flex items-center gap-3 bg-charlton-red px-4 py-4 shadow-md">
        <button type="button" onClick={onBack} className="text-xl text-white" aria-label="Back">
          ←
        </button>
        <h1 className="text-lg font-extrabold uppercase tracking-wide text-white">Saved Lineups</h1>
      </header>

      {lineups.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-gray-400">
          No lineups saved yet. Build a Starting XI and tap "Save Lineup".
        </p>
      ) : (
        <ul className="divide-y divide-white/10">
          {lineups.map((lineup) => (
            <li key={lineup.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <button type="button" onClick={() => onLoad(lineup)} className="flex-1 text-left">
                <p className="text-sm font-semibold text-white">{lineup.name}</p>
                <p className="text-xs text-gray-400">
                  {lineup.formation} · {new Date(lineup.savedAt).toLocaleString()}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onDelete(lineup.id)}
                className="shrink-0 rounded-md border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/70 hover:border-charlton-red hover:text-charlton-red"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
