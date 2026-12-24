import { useRef, useState } from 'react'
import { Download, Trash2, Upload } from 'lucide-react'
import { LEVELS, LEVEL_NAMES } from '../lib/data'

export default function SettingsPanel({ state, update, reset, replace }) {
  const [confirmReset, setConfirmReset] = useState(false)
  const [message, setMessage] = useState('')
  const fileRef = useRef(null)

  function exportProgress() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'deutsch-meister-progress.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  function importProgress(file) {
    file.text().then((text) => {
      try {
        const parsed = JSON.parse(text)
        if (typeof parsed !== 'object' || parsed === null || !('cards' in parsed)) throw new Error('bad file')
        replace(parsed)
        setMessage('Progress imported.')
      } catch {
        setMessage('That file does not look like a Deutsch Meister progress export.')
      }
    })
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
      <p className="mt-1 text-slate-600">
        No account, no server: your profile and progress live only in this browser.
        Export a backup if you switch devices.
      </p>

      <section className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Your name (optional)</span>
          <input
            value={state.name}
            onChange={(e) => update((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g. Dev"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Current level</span>
          <select
            value={state.level}
            onChange={(e) => update((p) => ({ ...p, level: e.target.value }))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5"
          >
            {LEVELS.map((l) => <option key={l} value={l}>{l} — {LEVEL_NAMES[l]}</option>)}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-slate-700">Daily XP goal</span>
          <select
            value={state.dailyGoal}
            onChange={(e) => update((p) => ({ ...p, dailyGoal: Number(e.target.value) }))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5"
          >
            {[10, 20, 30, 50, 100].map((n) => <option key={n} value={n}>{n} XP a day</option>)}
          </select>
          <span className="mt-1.5 block text-sm text-slate-500">Card review = 2 XP · correct quiz answer = 5 XP · finished lesson = 10 XP.</span>
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block text-sm font-medium text-slate-700">Show Hinglish explanations</span>
            <span className="block text-sm text-slate-500">Hindi written in Roman script, alongside English.</span>
          </span>
          <input
            type="checkbox"
            checked={state.showHinglish}
            onChange={(e) => update((p) => ({ ...p, showHinglish: e.target.checked }))}
            className="h-5 w-5 accent-slate-900"
          />
        </label>
      </section>

      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-semibold text-slate-900">Your data</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <button onClick={exportProgress} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-800 hover:bg-slate-50">
            <Download size={16} aria-hidden /> Export progress
          </button>
          <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 font-medium text-slate-800 hover:bg-slate-50">
            <Upload size={16} aria-hidden /> Import progress
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => e.target.files[0] && importProgress(e.target.files[0])}
          />
        </div>
        {message && <p className="mt-3 text-sm text-slate-600" role="status">{message}</p>}

        <div className="mt-6 border-t border-slate-100 pt-5">
          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-red-800">Delete all progress in this browser? This cannot be undone.</p>
              <button onClick={() => { reset(); setConfirmReset(false); setMessage('Progress cleared.') }} className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700">
                Yes, delete everything
              </button>
              <button onClick={() => setConfirmReset(false)} className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-800 hover:bg-slate-50">
                Keep my progress
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirmReset(true)} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 font-medium text-red-700 hover:bg-red-50">
              <Trash2 size={16} aria-hidden /> Reset progress
            </button>
          )}
        </div>
      </section>
    </div>
  )
}
