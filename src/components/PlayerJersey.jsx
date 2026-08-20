function surnameOf(fullName) {
  if (!fullName) return ''
  const parts = fullName.trim().split(/\s+/)
  return parts[parts.length - 1]
}

/**
 * A jersey badge showing a shirt number, the player's surname underneath,
 * and (on the pitch) the top reserves for that slot in smaller grey text.
 */
export default function PlayerJersey({ number, name, reserves = [], variant = 'pitch', selected = false }) {
  const surname = surnameOf(name)

  if (variant === 'compact') {
    return (
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 bg-charlton-red text-sm font-bold text-white shadow ${
          selected ? 'border-dashed border-yellow-400' : 'border-white/50'
        }`}
      >
        {number ?? '–'}
      </div>
    )
  }

  return (
    <div className="flex w-16 flex-col items-center gap-0.5 select-none">
      <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-dashed border-yellow-400 bg-charlton-red shadow-lg shadow-black/30">
        <span className="text-base font-bold text-white">{number ?? '–'}</span>
      </div>
      <span className="max-w-full truncate text-center text-[10px] font-bold uppercase tracking-wide text-white drop-shadow-sm">
        {surname}
      </span>
      {reserves.length > 0 && (
        <span className="max-w-full truncate text-center text-[8px] leading-tight text-gray-400">
          {reserves.map((r) => surnameOf(r.name)).join(' · ')}
        </span>
      )}
    </div>
  )
}
