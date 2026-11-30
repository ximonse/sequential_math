export default function PracticeSpeechControls({ speech }) {
  if (!speech.available) return null
  const toggleLabel = speech.automatic ? 'Stäng av automatisk uppläsning' : 'Slå på automatisk uppläsning'
  return <div className="flex flex-wrap items-center justify-end gap-2 text-sm text-gray-600">
    <span>Tryck på högtalaren, eller håll på en text, för att lyssna.</span>
    {speech.hasText && <button type="button" aria-label="Läs upp" title="Läs upp"
      className="min-h-11 min-w-11 rounded-lg border border-gray-300 bg-white text-base hover:bg-gray-50"
      onClick={speech.speakCurrent}><span aria-hidden="true">🔊</span></button>}
    {/* Words rather than a second speaker icon: the one beside it starts the reading,
        this one decides whether it starts by itself. */}
    {speech.canToggleAutomatic && <button type="button" aria-label={toggleLabel} title={toggleLabel}
      aria-pressed={speech.automatic} className={`min-h-11 rounded-lg border px-2 text-sm ${speech.automatic
        ? 'border-blue-300 bg-blue-50 font-medium text-blue-900' : 'border-gray-300 bg-white text-gray-700'}`}
      onClick={speech.toggleAutomatic}>Automatiskt</button>}
  </div>
}
