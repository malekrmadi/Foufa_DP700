import { Link } from 'react-router-dom';
import { useProgress } from '../lib/store.jsx';
import { chapters, questionById } from '../lib/content.js';
import { masteryByChapter } from '../lib/scoring.js';
import { generateRoadmap, LEVELS } from '../lib/roadmap.js';
import { todayISO, formatLong, daysBetween } from '../lib/dates.js';
import { PERSONAL } from '../config/personal.js';
import { TaskList } from '../components/Widgets.jsx';

const KIND_ICON = { chapters: '📘', exam: '⏱️', final: '🌙' };

export function Roadmap() {
  const { state, setRoadmap } = useProgress();
  const rm = state.roadmap;
  const today = todayISO();

  if (!rm) {
    return (
      <div className="page">
        <div className="card cta">
          <h1>🗺️ Ma feuille de route</h1>
          <p>Ta feuille de route se construit à partir de ton test de positionnement.</p>
          <Link className="btn btn-big" to="/diagnostic">Passer le test de positionnement</Link>
        </div>
      </div>
    );
  }

  const allTasks = rm.days.flatMap((d) => d.tasks);
  const doneCount = allTasks.filter((t) => state.done[t.id]).length;

  const recompute = () => {
    const m = masteryByChapter(state.attempts, questionById, chapters.map((c) => c.id));
    const scores = Object.fromEntries(chapters.map((c) => [c.id, m[c.id].pct]));
    setRoadmap({ created: today, ...generateRoadmap({ startDate: today, examDate: PERSONAL.examDate, chapters, scores }) });
  };

  return (
    <div className="page">
      <div className="card">
        <div className="card-head">
          <h1>🗺️ Ma feuille de route jusqu'au 25</h1>
          <span className="pill">{doneCount} / {allTasks.length} tâches faites</span>
        </div>
        <div className="bar big"><div style={{ width: `${(doneCount / Math.max(1, allTasks.length)) * 100}%` }} /></div>
        <p className="muted">Construite le {formatLong(rm.created)} à partir de ton niveau. Coche les tâches au fur et à mesure.
          Si tu as pris de l'avance ou du retard, tu peux la recalculer avec ton niveau actuel.</p>
        <button className="btn btn-ghost" onClick={recompute}>🔄 Recalculer à partir d'aujourd'hui</button>
      </div>

      <div className="card">
        <h2>Ordre de priorité de tes chapitres</h2>
        <div className="chips">
          {rm.ranking.map((r) => (
            <Link key={r.id} to={`/cours/${r.id}`} className={`chip lvl-${r.level}`} title={LEVELS[r.level].label}>
              Ch.{r.id} {r.title} {r.pct != null && <b>{Math.round(r.pct * 100)}%</b>}
            </Link>
          ))}
        </div>
        <p className="muted small">🔴 à travailler en priorité · 🟠 à consolider · 🟢 déjà solide</p>
      </div>

      <ol className="timeline">
        {rm.days.map((d) => {
          const isToday = d.date === today;
          const past = d.date < today;
          const dDone = d.tasks.filter((t) => state.done[t.id]).length;
          return (
            <li key={d.date} className={`tl-day ${isToday ? 'today' : ''} ${past ? 'past' : ''} kind-${d.kind}`}>
              <div className="tl-date">
                <b>{formatLong(d.date)}</b>
                <span>J-{daysBetween(d.date, PERSONAL.examDate)}</span>
              </div>
              <div className="card tl-card">
                <div className="card-head">
                  <h3>{KIND_ICON[d.kind]} {d.title}</h3>
                  {isToday && <span className="pill pill-today">Aujourd'hui</span>}
                  <span className="muted small">{dDone}/{d.tasks.length}</span>
                </div>
                <TaskList day={d} />
              </div>
            </li>
          );
        })}
        <li className="tl-day kind-exam-day">
          <div className="tl-date"><b>{formatLong(PERSONAL.examDate)}</b><span>Jour J</span></div>
          <div className="card tl-card final-card">
            <h3>🏆 Examen DP-700</h3>
            <p>Respire, lis bien chaque question, élimine les mauvaises réponses. Tu as tout préparé, {PERSONAL.nickname}. 💜</p>
          </div>
        </li>
      </ol>
    </div>
  );
}
