import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { chapters, chapterById, regular, questionById, DOMAINS } from '../lib/content.js';
import { masteryByChapter } from '../lib/scoring.js';
import { sectionAnchor } from '../lib/parser.js';
import { pickPractice } from '../lib/select.js';
import { useProgress } from '../lib/store.jsx';
import { Markdown } from '../components/Markdown.jsx';
import { QuizSession } from '../components/QuizSession.jsx';

export function Courses() {
  const { state } = useProgress();
  const mastery = masteryByChapter(state.attempts, questionById, chapters.map((c) => c.id));
  return (
    <div className="page">
      <h1>📚 Cours & fiches</h1>
      <p className="muted">12 chapitres qui couvrent tout le programme officiel. Chaque chapitre contient un cours, une fiche synthèse, les pièges de l'examen, le vocabulaire anglais et des flashcards.</p>
      {['D1', 'D2', 'D3'].map((d) => (
        <section key={d}>
          <h2 className="domain-title">{d} · {DOMAINS[d]}</h2>
          <div className="chapter-grid">
            {chapters.filter((c) => c.domain === d).map((c) => {
              const m = mastery[c.id];
              const count = regular.filter((q) => q.chapter === c.id).length;
              return (
                <Link key={c.id} to={`/cours/${c.id}`} className="chapter-card">
                  <span className="ch-num">{c.id}</span>
                  <b>{c.title}</b>
                  <span className="muted small">{c.duration}</span>
                  <span className="ch-meta">
                    {state.read[c.id] ? '✅ Lu' : '📖 À lire'} · {count} questions
                    {m.pct != null && <> · <b>{Math.round(m.pct * 100)} %</b> de réussite</>}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

const TABS = [
  { id: 'cours', label: '📖 Cours' },
  { id: 'fiche', label: '📄 Fiche synthèse' },
  { id: 'quiz', label: '🎯 Quiz du chapitre' },
];

export function Chapter() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { state, markRead } = useProgress();
  const ch = chapterById[id];
  const tab = params.get('onglet') || 'cours';
  const target = params.get('s');
  const [quizKey, setQuizKey] = useState(0);
  // Tirage figé pour toute la session (sinon chaque réponse relancerait un tirage).
  const quizQs = useMemo(
    () => pickPractice(regular, { chapters: [id], n: 10 }, state.attempts),
    [id, quizKey], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    if (!target || tab !== 'cours') return;
    const t = setTimeout(() => {
      const el = document.getElementById(sectionAnchor(target));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.add('flash-target');
        setTimeout(() => el.classList.remove('flash-target'), 2500);
      }
    }, 150);
    return () => clearTimeout(t);
  }, [target, tab, id]);

  if (!ch) return <div className="page"><p>Chapitre introuvable.</p><Link to="/cours">Retour aux cours</Link></div>;

  const idx = chapters.findIndex((c) => c.id === id);
  const prev = chapters[idx - 1];
  const next = chapters[idx + 1];
  const setTab = (t) => setParams(t === 'cours' ? {} : { onglet: t });
  return (
    <div className="page chapter">
      <Link to="/cours" className="back">← Tous les chapitres</Link>
      <header className="chapter-head">
        <span className="ch-num big">{ch.id}</span>
        <div>
          <h1>{ch.title}</h1>
          <p className="muted">{ch.domain} · {DOMAINS[ch.domain]} · {ch.duration}</p>
        </div>
      </header>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
        <Link className="tab" to={`/flashcards?ch=${ch.id}`}>🃏 Flashcards ({ch.flashcards.length})</Link>
      </div>

      {tab === 'cours' && (
        <div className="chapter-layout">
          <nav className="toc">
            <b>Sommaire</b>
            {ch.sections.map((s) => (
              <a key={s.sec} href={`#${sectionAnchor(s.sec)}`} onClick={(e) => { e.preventDefault(); document.getElementById(sectionAnchor(s.sec))?.scrollIntoView({ behavior: 'smooth' }); }}>
                {s.sec} {s.title.replace(/\(.*?\)/g, '').trim()}
              </a>
            ))}
            <a href="#pieges" onClick={(e) => { e.preventDefault(); document.getElementById('pieges')?.scrollIntoView({ behavior: 'smooth' }); }}>🎯 Pièges de l'examen</a>
          </nav>
          <div className="card prose">
            <Markdown>{ch.course}</Markdown>
            <div className="chapter-end">
              {state.read[ch.id]
                ? <p>✅ Chapitre lu. Bravo !</p>
                : <button className="btn" onClick={() => markRead(ch.id)}>J'ai lu ce chapitre ✅</button>}
              <button className="btn btn-ghost" onClick={() => setTab('fiche')}>Voir la fiche synthèse →</button>
              <button className="btn btn-ghost" onClick={() => setTab('quiz')}>Faire le quiz →</button>
            </div>
          </div>
        </div>
      )}

      {tab === 'fiche' && (
        <div className="card prose fiche">
          <Markdown>{ch.fiche}</Markdown>
          <button className="btn btn-ghost no-print" onClick={() => window.print()}>🖨️ Imprimer la fiche</button>
        </div>
      )}

      {tab === 'quiz' && (
        <QuizSession key={quizKey} questions={quizQs} title={`Quiz du chapitre ${ch.id}`} onRestart={() => setQuizKey((k) => k + 1)} />
      )}

      <div className="chapter-nav">
        {prev ? <Link to={`/cours/${prev.id}`}>← Ch.{prev.id} {prev.title}</Link> : <span />}
        {next && <Link to={`/cours/${next.id}`}>Ch.{next.id} {next.title} →</Link>}
      </div>
    </div>
  );
}
