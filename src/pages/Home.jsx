import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PERSONAL } from '../config/personal.js';
import { useProgress, dueMistakes, dayStreak } from '../lib/store.jsx';
import { chapters, questionById, DOMAINS } from '../lib/content.js';
import { masteryByChapter, readiness } from '../lib/scoring.js';
import { cheer } from '../lib/encouragement.js';
import { todayISO, formatLong } from '../lib/dates.js';
import { Ring, Bar, TaskList, Stat } from '../components/Widgets.jsx';

export function currentDay(roadmap) {
  if (!roadmap?.days?.length) return null;
  const today = todayISO();
  return roadmap.days.find((d) => d.date === today)
    || roadmap.days.find((d) => d.date > today)
    || roadmap.days.at(-1);
}

export function Home() {
  const { state } = useProgress();
  const greeting = useMemo(() => cheer.greeting(), []);
  const mastery = masteryByChapter(state.attempts, questionById, chapters.map((c) => c.id));
  const score = readiness(mastery, chapters);
  const answered = Object.keys(state.attempts).length;
  const due = dueMistakes(state.leitner).length;
  const day = currentDay(state.roadmap);

  const domainPct = (d) => {
    const vals = chapters.filter((c) => c.domain === d).map((c) => mastery[c.id].pct).filter((v) => v != null);
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
  };

  return (
    <div className="page home">
      <section className="hero">
        <div>
          <h1>{greeting}</h1>
          <p className="love">« {PERSONAL.loveNote} » <span>{PERSONAL.signature}</span></p>
        </div>
        <Ring value={score} label="préparation /1000" />
      </section>

      {!state.diagnostic ? (
        <section className="card cta">
          <h2>🧭 Première étape : ton test de positionnement</h2>
          <p>24 questions (2 par chapitre), environ 25 minutes, <b>sans correction pendant le test</b>.
            À la fin, tu verras tes points forts et tes points faibles, et je te prépare <b>ta feuille de route jour par jour jusqu'au 25</b>.</p>
          <Link className="btn btn-big" to="/diagnostic">Commencer le test 🚀</Link>
        </section>
      ) : day && (
        <section className="card">
          <div className="card-head">
            <h2>📅 Aujourd'hui : {day.title}</h2>
            <span className="muted">{formatLong(day.date)}</span>
          </div>
          <TaskList day={day} />
          <Link to="/parcours" className="link-more">Voir tout mon parcours →</Link>
        </section>
      )}

      <section className="stats">
        <Stat icon="🔥" value={dayStreak(state.activeDays)} label="jour(s) d'affilée" />
        <Stat icon="✍️" value={answered} label="questions travaillées" />
        <Link to="/erreurs" className="stat-link"><Stat icon="📒" value={due} label="à revoir aujourd'hui" /></Link>
        <Stat icon="⏱️" value={state.exams.length} label="examen(s) blanc(s)" />
      </section>

      <section className="card">
        <h2>Mon niveau par domaine</h2>
        {['D1', 'D2', 'D3'].map((d) => <Bar key={d} label={`${d} · ${DOMAINS[d]}`} pct={domainPct(d)} />)}
        <p className="muted small">La barre de réussite de l'examen est à 700/1000. Vise 800 sur deux examens blancs d'affilée pour être sereine.</p>
      </section>

      <section className="quick">
        <Link to="/entrainement" className="quick-card">🎯<b>S'entraîner</b><span>par chapitre ou en mélange</span></Link>
        <Link to="/flashcards" className="quick-card">🃏<b>Flashcards</b><span>5 minutes, partout</span></Link>
        <Link to="/examen" className="quick-card">⏱️<b>Examen blanc</b><span>100 min, conditions réelles</span></Link>
        <Link to="/cours" className="quick-card">📚<b>Cours & fiches</b><span>12 chapitres</span></Link>
      </section>
    </div>
  );
}
