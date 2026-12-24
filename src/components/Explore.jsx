import { useState } from 'react'
import { Briefcase, ChevronDown, Globe2, Volume2 } from 'lucide-react'
import { cultureCards, interviewQuestions, speakGerman } from '../lib/data'
import PlacementTest from './PlacementTest'

export default function Explore({ state, update }) {
  const [tab, setTab] = useState('culture')
  const tabs = [
    { id: 'culture', label: 'Culture notes', icon: Globe2 },
    { id: 'interview', label: 'Interview prep', icon: Briefcase },
    { id: 'placement', label: 'Placement test', icon: ChevronDown },
  ]

  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Explore</h1>
      <p className="mt-1 text-slate-600">Context that makes the language stick — and an optional check of where you stand.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-full px-4 py-2 text-sm font-medium ${tab === id ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'culture' && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {cultureCards.map((card) => (
            <article key={card.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="font-semibold text-slate-900">{card.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{card.content}</p>
              {state.showHinglish && card.hinglish && <p className="mt-2 text-sm leading-relaxed text-slate-500">{card.hinglish}</p>}
              {card.tip && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{card.tip}</p>}
            </article>
          ))}
        </div>
      )}

      {tab === 'interview' && <Interview state={state} />}
      {tab === 'placement' && <PlacementTest state={state} update={update} />}
    </div>
  )
}

function Interview({ state }) {
  const [openId, setOpenId] = useState(null)
  const [drafts, setDrafts] = useState({})

  return (
    <div className="mt-6 space-y-4">
      <p className="text-sm text-slate-600">
        Common German job-interview questions. Write or say your own answer first, then compare
        with the model answer. Nothing you type leaves your browser.
      </p>
      {interviewQuestions.map((item) => {
        const open = openId === item.id
        return (
          <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">{item.question}</h2>
                <p className="mt-0.5 text-sm text-slate-500">{item.englishTranslation}</p>
                {state.showHinglish && item.hinglishTranslation && (
                  <p className="text-sm text-slate-400">{item.hinglishTranslation}</p>
                )}
              </div>
              <button onClick={() => speakGerman(item.question)} aria-label="Hear the question" className="shrink-0 rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-50">
                <Volume2 size={16} aria-hidden />
              </button>
            </div>

            <textarea
              value={drafts[item.id] || ''}
              onChange={(e) => setDrafts({ ...drafts, [item.id]: e.target.value })}
              rows={3}
              placeholder="Your answer in German…"
              className="mt-4 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-800"
            />

            <button onClick={() => setOpenId(open ? null : item.id)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-800 hover:underline" aria-expanded={open}>
              {open ? 'Hide model answer' : 'Show model answer'}
              <ChevronDown size={15} className={open ? 'rotate-180 transition' : 'transition'} aria-hidden />
            </button>

            {open && (
              <div className="mt-3 rounded-xl bg-slate-50 p-4">
                <p className="leading-relaxed text-slate-800">{item.modelAnswer}</p>
                <button onClick={() => speakGerman(item.modelAnswer)} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
                  <Volume2 size={14} aria-hidden /> Listen
                </button>
                {item.englishModelAnswer && <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.englishModelAnswer}</p>}
                {Array.isArray(item.tips) && item.tips.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-600">
                    {item.tips.map((tip, i) => <li key={i}>{tip}</li>)}
                  </ul>
                )}
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
