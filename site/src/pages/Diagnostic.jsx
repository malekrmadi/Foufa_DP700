import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { regular, chapters, chapterById } from '../lib/content.js';
import { pickDiagnostic } from '../lib/select.js';
import { isAnswered, isCorrect } from '../lib/scoring.js';
import { generateRoadmap, LEVELS } from '../lib/roadmap.js';
import { useProgress } from '../lib/store.jsx';
import { todayISO } from '../lib/dates.js';
import { PERSONAL } from '../config/personal.js';
import { endMessage } from '../lib/encouragement.js';
import { QuestionCard } from '../components/QuestionCard.jsx';
import { Bar } from '../components/Widgets.jsx';
import { Confetti } from '../components/Confetti.jsx';

const NUDGES = [
  'Pas de stress : ce test sert juste à savoir d\'où tu pars 💜',
  'Si tu ne sais pas, choisis ce qui te semble le plus logique. Pas de pénalité !',
  'Tu avances bien, continue comme ça ✨',
  'Plus que quelques questions, tu y es presque 💪',
];

export function Diagnostic() {
  const { state, recordAnswer, saveDiagnostic } = useProgress();
  const navigate = useNavigate();
  const [phase, setPhase] = useState(state.diagnostic ? 'results' : 'intro');
  const [qs, setQs] = useState([]);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState({});

  const start = () => { setQs(pickDiagnostic(regular)); setI(0); setAnswers({}); setPhase('run'); };

  const finish = () => {
    const byChapter = {};
    for (const q of qs) {
      const ok = isCorrect(q, answers[q.id]);
      recordAnswer(q.id, ok, 'diag');
      byChapter[q.chapter] ||= { ok: 0, total: 0 };
      byChapter[q.chapter].total += 1;
      if (ok) byChapter[q.chapter].ok += 1;
    }
    const scores = Object.fromEntries(chapters.map((c) => [c.id, byChapter[c.id] ? byChapter[c.id].ok / byChapter[c.id].total : null]));
    const diagnostic = { date: todayISO(), byChapter, questionIds: qs.map((q) => q.id), answers };
    const roadmap = { created: todayISO(), ...generateRoadmap({ startDate: todayISO(), examDate: PERSONAL.examDate, chapters, scores }) };
    saveDiagnostic(diagnostic, roadmap);
    setPhase('results');
    window.scrollTo(0, 0);
  };

  if (phase === 'intro') {
    return (
      <div className="page">
        <div className="card cta">
          <h1>🧭 Test de positionnement</h1>
          <p>Coucou {PERSONAL.nickname} ! Avant de réviser, on regarde où tu en es.</p>
          <ul className="bullets">
            <li><b>24 questions</b>, 2 par chapitre, sur tout le programme de la DP-700</li>
            <li><b>Aucune correction pendant le test</b> : réponds à l'instinct, sans stress</li>
            <li>À la fin : tes résultats par chapitre, la correction complète et <b>ta feuille de route personnalisée jusqu'au 25</b></li>
          </ul>
          {state.diagnostic && <p className="warn">⚠️ Refaire le test remplacera ta feuille de route actuelle.</p>}
          <button className="btn btn-big" onClick={start}>C'est parti 🚀</button>
        </div>
      </div>
    );
  }

  if (phase === 'run') {
    const q = qs[i];
    const last = i === qs.length - 1;
    return (
      <div className="page">
        <div className="progress-line">
          <div className="bar"><div style={{ width: `${(i / qs.length) * 100}%` }} /></div>
          <span>{i + 1} / {qs.length}</span>
        </div>
        <p className="nudge">{NUDGES[Math.min(NUDGES.length - 1, Math.floor((i / qs.length) * NUDGES.length))]}</p>
        <QuestionCard key={q.id} q={q} response={answers[q.id]} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
          revealed={false} number={i + 1} total={qs.length} />
        <div className="actions sticky-actions">
          <button className="btn btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>← Précédente</button>
          {!last && <button className="btn" onClick={() => setI(i + 1)}>{isAnswered(q, answers[q.id]) ? 'Suivante →' : 'Passer →'}</button>}
          {last && <button className="btn" onClick={finish}>Terminer et voir mes résultats 🎉</button>}
        </div>
      </div>
    );
  }

  return <DiagnosticResults onRetake={() => setPhase('intro')} goRoadmap={() => navigate('/parcours')} />;
}

function DiagnosticResults({ onRetake, goRoadmap }) {
  const { state } = useProgress();
  const d = state.diagnostic;
  const [showReview, setShowReview] = useState(false);
  if (!d) return null;
  const total = Object.values(d.byChapter).reduce((a, c) => a + c.total, 0);
  const ok = Object.values(d.byChapter).reduce((a, c) => a + c.ok, 0);
  const ranking = state.roadmap?.ranking || [];
  const groups = ['weak', 'medium', 'strong'].map((lvl) => ({ lvl, items: ranking.filter((r) => r.level === lvl) }));

  return (
    <div className="page">
      {ok / total >= 0.6 && <Confetti />}
      <div className="card summary">
        <h1>Tes résultats</h1>
        <div className="big-score">{ok} / {total}</div>
        <p className="end-msg">{endMessage(ok / total)}</p>
        <p>Je t'ai préparé <b>ta feuille de route jour par jour</b> : elle commence par les chapitres où tu as eu le plus de mal.</p>
        <div className="row">
          <button className="btn btn-big" onClick={goRoadmap}>Voir ma feuille de route 🗺️</button>
          <button className="btn btn-ghost" onClick={() => setShowReview((s) => !s)}>{showReview ? 'Masquer' : 'Voir'} la correction</button>
        </div>
      </div>

      <div className="grid3">
        {groups.map(({ lvl, items }) => (
          <div key={lvl} className={`card level-card lvl-${lvl}`}>
            <h3>{LEVELS[lvl].label}</h3>
            {items.length === 0 && <p className="muted">Aucun chapitre</p>}
            {items.map((r) => (
              <Bar key={r.id} label={`Ch.${r.id} ${r.title}`} pct={r.pct} to={`/cours/${r.id}`}
                sub={d.byChapter[r.id] ? `${d.byChapter[r.id].ok}/${d.byChapter[r.id].total} bonnes réponses` : null} />
            ))}
          </div>
        ))}
      </div>

      {showReview && (
        <div className="review">
          <h2>Correction détaillée</h2>
          {d.questionIds.map((id, k) => {
            const q = regular.find((x) => x.id === id);
            return q ? <QuestionCard key={id} q={q} response={d.answers[id]} onChange={() => {}} revealed number={k + 1} total={d.questionIds.length} /> : null;
          })}
        </div>
      )}

      <p className="muted center"><Link to="#" onClick={(e) => { e.preventDefault(); onRetake(); }}>Refaire le test de positionnement</Link>
        {' · '}Chapitres testés : {Object.keys(d.byChapter).map((c) => chapterById[c] && `Ch.${c}`).filter(Boolean).length} / 12</p>
    </div>
  );
}
