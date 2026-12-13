import { useProgress, dayStreak } from '../lib/store.jsx';
import { chapters, questionById, regular, allFlashcards, DOMAINS } from '../lib/content.js';
import { masteryByChapter, readiness } from '../lib/scoring.js';
import { Ring, Bar, Stat } from '../components/Widgets.jsx';
import { formatLong } from '../lib/dates.js';

export function Stats() {
  const { state } = useProgress();
  const mastery = masteryByChapter(state.attempts, questionById, chapters.map((c) => c.id));
  const score = readiness(mastery, chapters);
  const totalAttempts = Object.values(state.attempts).reduce((a, l) => a + l.length, 0);
  const seen = Object.keys(state.attempts).length;
  const flashMastered = allFlashcards.filter((c) => state.flash[c.id]?.box >= 4).length;
  const best = state.exams.reduce((m, e) => Math.max(m, e.score), 0);

  return (
    <div className="page">
      <h1>📈 Ma progression</h1>
      <div className="card hero-stats">
        <Ring value={score} label="préparation estimée" />
        <div className="stats">
          <Stat icon="🔥" value={dayStreak(state.activeDays)} label="jours d'affilée" />
          <Stat icon="✍️" value={`${seen}/${regular.length}`} label="questions vues" />
          <Stat icon="🔁" value={totalAttempts} label="réponses données" />
          <Stat icon="🃏" value={`${flashMastered}/${allFlashcards.length}`} label="flashcards maîtrisées" />
          <Stat icon="🏆" value={best || '—'} label="meilleur examen blanc" />
          <Stat icon="📖" value={`${Object.keys(state.read).length}/12`} label="chapitres lus" />
        </div>
      </div>
      <p className="muted small">La préparation estimée correspond à la moyenne de tes taux de réussite (dernière tentative de chaque question) sur les 3 domaines. Un domaine jamais travaillé compte pour 0.</p>

      {['D1', 'D2', 'D3'].map((d) => (
        <div key={d} className="card">
          <h2>{d} · {DOMAINS[d]}</h2>
          {chapters.filter((c) => c.domain === d).map((c) => {
            const m = mastery[c.id];
            const total = regular.filter((q) => q.chapter === c.id).length;
            return <Bar key={c.id} label={`Ch.${c.id} ${c.title}`} pct={m.pct} to={`/cours/${c.id}`} sub={`${m.seen}/${total} questions vues${state.read[c.id] ? ' · cours lu ✅' : ''}`} />;
          })}
        </div>
      ))}

      {state.exams.length > 0 && (
        <div className="card">
          <h2>Évolution aux examens blancs</h2>
          <div className="exam-trend">
            {state.exams.map((e, k) => (
              <div key={k} className="trend-col" title={`${formatLong(e.date)} : ${e.score}`}>
                <div className={`trend-bar ${e.score >= 700 ? 'ok' : 'ko'}`} style={{ height: `${e.score / 10}%` }}><span>{e.score}</span></div>
                <small>#{k + 1}</small>
              </div>
            ))}
            <div className="trend-line" style={{ bottom: '70%' }}><span>700</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
