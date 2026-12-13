import { Link } from 'react-router-dom';
import { useProgress } from '../lib/store.jsx';

export function Ring({ value, max = 1000, label, size = 132 }) {
  const pct = value == null ? 0 : Math.min(1, value / max);
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = value == null ? '#d4d4d8' : value >= 700 ? '#059669' : value >= 500 ? '#f59e0b' : '#e11d48';
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={r} className="ring-bg" />
        <circle cx="60" cy="60" r={r} className="ring-fg" stroke={color}
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 60 60)" />
        {max === 1000 && <line x1="60" y1="2" x2="60" y2="14" className="ring-mark" transform={`rotate(${0.7 * 360} 60 60)`} />}
      </svg>
      <div className="ring-text">
        <b>{value == null ? '—' : value}</b>
        <span>{label}</span>
      </div>
    </div>
  );
}

export function Bar({ pct, label, sub, to }) {
  const v = pct == null ? null : Math.round(pct * 100);
  const color = v == null ? '#d4d4d8' : v >= 80 ? '#059669' : v >= 50 ? '#f59e0b' : '#e11d48';
  const content = (
    <>
      <div className="bar-head"><span>{label}</span><b>{v == null ? 'pas encore testé' : `${v} %`}</b></div>
      <div className="bar"><div style={{ width: `${v ?? 0}%`, background: color }} /></div>
      {sub && <small>{sub}</small>}
    </>
  );
  return to ? <Link to={to} className="bar-block">{content}</Link> : <div className="bar-block">{content}</div>;
}

export function TaskList({ day }) {
  const { state, toggleTask } = useProgress();
  return (
    <ul className="tasks">
      {day.tasks.map((t) => {
        const done = Boolean(state.done[t.id]);
        return (
          <li key={t.id} className={done ? 'done' : ''}>
            <button type="button" className="check" onClick={() => toggleTask(t.id)} aria-label={done ? 'Marquer comme non fait' : 'Marquer comme fait'}>
              {done ? '✓' : ''}
            </button>
            <Link to={t.route} className="task-label">{t.label}</Link>
          </li>
        );
      })}
    </ul>
  );
}

export function Stat({ icon, value, label }) {
  return (
    <div className="stat">
      <span className="stat-icon">{icon}</span>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}
