import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { PERSONAL } from '../config/personal.js';
import { daysBetween, todayISO } from '../lib/dates.js';
import { useProgress, dueMistakes } from '../lib/store.jsx';

const NAV = [
  { to: '/', icon: '🏠', label: 'Accueil', end: true },
  { to: '/parcours', icon: '🗺️', label: 'Mon parcours' },
  { to: '/cours', icon: '📚', label: 'Cours & fiches' },
  { to: '/entrainement', icon: '🎯', label: 'Entraînement' },
  { to: '/flashcards', icon: '🃏', label: 'Flashcards' },
  { to: '/erreurs', icon: '📒', label: 'Carnet d\'erreurs', badge: true },
  { to: '/examen', icon: '⏱️', label: 'Examen blanc' },
  { to: '/progres', icon: '📈', label: 'Ma progression' },
];

export function Layout() {
  const { state } = useProgress();
  const { pathname } = useLocation();
  const left = daysBetween(todayISO(), PERSONAL.examDate);
  const due = dueMistakes(state.leitner).length;

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-heart">💜</span>
          <div>
            <div className="brand-name">{PERSONAL.nickname} × DP-700</div>
            <div className="brand-sub">Fabric Data Engineer</div>
          </div>
        </div>
        <div className="countdown">
          {left > 1 && <><b>J-{left}</b><span>avant l'examen</span></>}
          {left === 1 && <><b>Demain !</b><span>Tu es prête 💪</span></>}
          {left === 0 && <><b>Jour J</b><span>Tu vas tout déchirer 🔥</span></>}
          {left < 0 && <><b>🏆</b><span>Examen passé</span></>}
        </div>
        <nav>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className="nav-link">
              <span className="nav-icon">{n.icon}</span>
              <span className="nav-label">{n.label}</span>
              {n.badge && due > 0 && <span className="nav-badge">{due}</span>}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/reglages" className="nav-link nav-settings"><span className="nav-icon">⚙️</span><span className="nav-label">Sauvegarde</span></NavLink>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
