import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { chapters, regular, questions as allQuestions, DOMAINS } from '../lib/content.js';
import { pickPractice, TYPE_LABELS, LEVEL_LABELS } from '../lib/select.js';
import { useProgress } from '../lib/store.jsx';
import { QuizSession } from '../components/QuizSession.jsx';

const COUNTS = [5, 10, 20, 30, 0];
const SOURCES = [
  { id: 'all', label: 'Toutes (les nouvelles d\'abord)' },
  { id: 'new', label: 'Jamais vues' },
  { id: 'wrong', label: 'Ratées la dernière fois' },
];

// Le key force une nouvelle session quand on arrive depuis un autre lien (?ch=…&n=…).
export function Practice() {
  const [params] = useSearchParams();
  return <PracticeInner key={params.toString()} params={params} />;
}

function PracticeInner({ params }) {
  const { state } = useProgress();
  const preCh = params.get('ch');
  const preN = Number(params.get('n')) || 10;

  const [cfg, setCfg] = useState({
    chapters: preCh ? [preCh] : [],
    levels: [],
    types: [],
    n: preN,
    source: 'all',
    withCases: false,
  });
  const [session, setSession] = useState(() =>
    params.get('ch') || params.get('n') ? pickPractice(regular, { chapters: preCh ? [preCh] : [], n: preN }, state.attempts) : null);
  const [key, setKey] = useState(0);

  const toggle = (field, v) => setCfg((c) => ({ ...c, [field]: c[field].includes(v) ? c[field].filter((x) => x !== v) : [...c[field], v] }));
  const pool = cfg.withCases ? allQuestions : regular;
  const available = pickPractice(pool, { ...cfg, n: 0 }, state.attempts).length;

  const start = () => { setSession(pickPractice(pool, cfg, state.attempts)); setKey((k) => k + 1); };

  if (session) {
    return (
      <div className="page">
        <button className="back linklike" onClick={() => setSession(null)}>← Changer les critères</button>
        <QuizSession key={key} questions={session} onRestart={() => setSession(null)} />
      </div>
    );
  }

  return (
    <div className="page">
      <h1>🎯 Entraînement</h1>
      <p className="muted">Correction immédiate, avec une explication pour chaque réponse et un lien vers le cours. Tes erreurs vont automatiquement dans ton carnet.</p>

      <div className="card">
        <div className="card-head">
          <h2>Chapitres</h2>
          <button className="linklike" onClick={() => setCfg((c) => ({ ...c, chapters: [] }))}>Tous (mélange)</button>
        </div>
        {['D1', 'D2', 'D3'].map((d) => (
          <div key={d} className="filter-group">
            <span className="filter-title">{d} · {DOMAINS[d]}</span>
            <div className="chips">
              {chapters.filter((c) => c.domain === d).map((c) => (
                <button key={c.id} className={`chip ${cfg.chapters.includes(c.id) ? 'on' : ''}`} onClick={() => toggle('chapters', c.id)}>
                  Ch.{c.id} {c.title}
                </button>
              ))}
            </div>
          </div>
        ))}
        {cfg.chapters.length === 0 && <p className="muted small">Aucun chapitre sélectionné = tous les chapitres mélangés.</p>}
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Niveau</h2>
          <div className="chips">
            {[1, 2, 3].map((l) => (
              <button key={l} className={`chip ${cfg.levels.includes(l) ? 'on' : ''}`} onClick={() => toggle('levels', l)}>{LEVEL_LABELS[l]}</button>
            ))}
          </div>
          <h2>Type de question</h2>
          <div className="chips">
            {Object.entries(TYPE_LABELS).map(([k, v]) => (
              <button key={k} className={`chip ${cfg.types.includes(k) ? 'on' : ''}`} onClick={() => toggle('types', k)}>{v}</button>
            ))}
          </div>
          <label className="check-line">
            <input type="checkbox" checked={cfg.withCases} onChange={(e) => setCfg((c) => ({ ...c, withCases: e.target.checked }))} />
            Inclure les questions des études de cas
          </label>
        </div>
        <div className="card">
          <h2>Nombre de questions</h2>
          <div className="chips">
            {COUNTS.map((n) => (
              <button key={n} className={`chip ${cfg.n === n ? 'on' : ''}`} onClick={() => setCfg((c) => ({ ...c, n }))}>{n || 'Toutes'}</button>
            ))}
          </div>
          <h2>Quelles questions ?</h2>
          <div className="chips">
            {SOURCES.map((s) => (
              <button key={s.id} className={`chip ${cfg.source === s.id ? 'on' : ''}`} onClick={() => setCfg((c) => ({ ...c, source: s.id }))}>{s.label}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="actions">
        <span className="muted">{available} question(s) disponible(s)</span>
        <button className="btn btn-big" disabled={!available} onClick={start}>
          Lancer {cfg.n && available > cfg.n ? cfg.n : available} question(s) 🚀
        </button>
      </div>
    </div>
  );
}
