import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { regular, cases, questionById, caseById, DOMAINS } from '../lib/content.js';
import { pickExam } from '../lib/select.js';
import { isAnswered, isCorrect, scoreOutOf1000 } from '../lib/scoring.js';
import { useProgress } from '../lib/store.jsx';
import { todayISO, formatLong } from '../lib/dates.js';
import { endMessage } from '../lib/encouragement.js';
import { PERSONAL } from '../config/personal.js';
import { QuestionCard } from '../components/QuestionCard.jsx';
import { Markdown } from '../components/Markdown.jsx';
import { Bar } from '../components/Widgets.jsx';
import { Confetti } from '../components/Confetti.jsx';

const RUN_KEY = 'foufa-dp700-exam-run';
const DURATION_MIN = 100;

function loadRun() {
  try { return JSON.parse(localStorage.getItem(RUN_KEY)); } catch { return null; }
}

export function Exam() {
  const { state, recordAnswer, addExam } = useProgress();
  const [run, setRun] = useState(loadRun);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (run) localStorage.setItem(RUN_KEY, JSON.stringify(run));
    else localStorage.removeItem(RUN_KEY);
  }, [run]);

  const start = () => {
    const ex = pickExam(regular, cases);
    setResult(null);
    setRun({
      mainIds: ex.main.map((q) => q.id),
      caseId: ex.caseStudy?.id || null,
      caseIds: ex.caseQuestions.map((q) => q.id),
      answers: {},
      flagged: [],
      section: 'main',
      idx: 0,
      startedAt: Date.now(),
      endsAt: Date.now() + DURATION_MIN * 60 * 1000,
    });
  };

  const submit = (r) => {
    const ids = [...r.mainIds, ...r.caseIds];
    const byDomain = {};
    let ok = 0;
    for (const id of ids) {
      const q = questionById[id];
      const good = isCorrect(q, r.answers[id]);
      recordAnswer(id, good, 'exam');
      if (good) ok += 1;
      byDomain[q.domain] ||= { ok: 0, total: 0 };
      byDomain[q.domain].total += 1;
      if (good) byDomain[q.domain].ok += 1;
    }
    const exam = {
      date: todayISO(),
      score: scoreOutOf1000(ok, ids.length),
      ok,
      total: ids.length,
      byDomain,
      durationSec: Math.round((Math.min(Date.now(), r.endsAt) - r.startedAt) / 1000),
      ids,
      answers: r.answers,
      flagged: r.flagged,
      caseId: r.caseId,
    };
    addExam(exam);
    setResult(exam);
    setRun(null);
    window.scrollTo(0, 0);
  };

  if (run) return <ExamRun run={run} setRun={setRun} onSubmit={submit} />;
  if (result) return <ExamResult exam={result} onRestart={start} />;

  return (
    <div className="page">
      <div className="card cta">
        <h1>⏱️ Examen blanc</h1>
        <p>Les conditions du jour J, {PERSONAL.nickname} :</p>
        <ul className="bullets">
          <li><b>~50 questions</b>, réparties sur les 3 domaines, dont <b>une étude de cas</b> à la fin</li>
          <li><b>{DURATION_MIN} minutes</b> chrono, avec un minuteur visible</li>
          <li><b>Aucune correction pendant l'examen</b>. Tu peux marquer 🚩 les questions pour y revenir</li>
          <li>Comme à l'examen : <b>une fois dans l'étude de cas, tu ne peux plus revenir</b> aux questions précédentes</li>
          <li>Score sur 1000. <b>La barre de réussite est à 700</b></li>
        </ul>
        <p className="muted small">Si tu fermes la page par erreur, ton examen reprend là où tu en étais (le chrono continue).</p>
        <button className="btn btn-big" onClick={start}>Démarrer l'examen 🍀</button>
      </div>

      {state.exams.length > 0 && (
        <div className="card">
          <h2>Mes examens blancs</h2>
          <table className="list-table">
            <thead><tr><th>Date</th><th>Score</th><th>D1</th><th>D2</th><th>D3</th><th>Durée</th><th></th></tr></thead>
            <tbody>
              {[...state.exams].reverse().map((e, k) => (
                <tr key={k}>
                  <td>{formatLong(e.date)}</td>
                  <td><b className={e.score >= 700 ? 'txt-ok' : 'txt-ko'}>{e.score}</b></td>
                  {['D1', 'D2', 'D3'].map((d) => <td key={d}>{e.byDomain[d] ? `${Math.round((e.byDomain[d].ok / e.byDomain[d].total) * 100)}%` : '—'}</td>)}
                  <td>{Math.round(e.durationSec / 60)} min</td>
                  <td><button className="linklike" onClick={() => setResult(e)}>Revoir</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function ExamRun({ run, setRun, onSubmit }) {
  const now = useNow();
  const [modal, setModal] = useState(null); // 'case' | 'submit' | null
  const submitted = useRef(false);
  const left = Math.max(0, run.endsAt - now);
  const ids = run.section === 'main' ? run.mainIds : run.caseIds;
  const q = questionById[ids[run.idx]];
  const study = run.caseId ? caseById[run.caseId] : null;
  const allIds = [...run.mainIds, ...run.caseIds];
  const unanswered = allIds.filter((id) => !isAnswered(questionById[id], run.answers[id])).length;

  useEffect(() => {
    if (left === 0 && !submitted.current) { submitted.current = true; onSubmit(run); }
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (p) => setRun((r) => ({ ...r, ...p }));
  const go = (idx) => { patch({ idx }); window.scrollTo(0, 0); };
  const setAnswer = (v) => setRun((r) => ({ ...r, answers: { ...r.answers, [q.id]: v } }));
  const toggleFlag = () => setRun((r) => ({ ...r, flagged: r.flagged.includes(q.id) ? r.flagged.filter((x) => x !== q.id) : [...r.flagged, q.id] }));
  const mm = String(Math.floor(left / 60000)).padStart(2, '0');
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0');
  const isLast = run.idx === ids.length - 1;

  return (
    <div className="page exam-run">
      <div className="exam-bar">
        <span className={`timer ${left < 10 * 60000 ? 'timer-low' : ''}`}>⏱️ {mm}:{ss}</span>
        <span className="muted">{run.section === 'main' ? 'Section 1 : questions' : `Section 2 : étude de cas, ${study?.title}`}</span>
        <button className="btn btn-small" onClick={() => setModal('submit')}>Terminer l'examen</button>
      </div>

      <div className="exam-grid">
        {ids.map((id, k) => {
          const a = isAnswered(questionById[id], run.answers[id]);
          return (
            <button key={id} className={`gcell ${k === run.idx ? 'cur' : ''} ${a ? 'ans' : ''} ${run.flagged.includes(id) ? 'flag' : ''}`} onClick={() => go(k)}>
              {(run.section === 'main' ? 0 : run.mainIds.length) + k + 1}
            </button>
          );
        })}
      </div>

      {run.section === 'case' && study && (
        <details className="case-box" open>
          <summary>📋 Scénario : {study.fullTitle}</summary>
          <Markdown>{study.context}</Markdown>
        </details>
      )}

      <QuestionCard key={q.id} q={q} response={run.answers[q.id]} onChange={setAnswer} revealed={false}
        number={(run.section === 'main' ? 0 : run.mainIds.length) + run.idx + 1} total={allIds.length}
        flagged={run.flagged.includes(q.id)} onFlag={toggleFlag} showCase={false} />

      <div className="actions sticky-actions">
        <button className="btn btn-ghost" disabled={run.idx === 0} onClick={() => go(run.idx - 1)}>← Précédente</button>
        {!isLast && <button className="btn" onClick={() => go(run.idx + 1)}>Suivante →</button>}
        {isLast && run.section === 'main' && run.caseIds.length > 0 && <button className="btn" onClick={() => setModal('case')}>Passer à l'étude de cas →</button>}
        {isLast && (run.section === 'case' || !run.caseIds.length) && <button className="btn" onClick={() => setModal('submit')}>Terminer l'examen ✅</button>}
      </div>

      {modal && (
        <div className="modal-back" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            {modal === 'case' ? (
              <>
                <h3>Passer à l'étude de cas ?</h3>
                <p>Comme à l'examen, <b>tu ne pourras plus revenir</b> aux questions de la section 1.
                  {run.flagged.filter((id) => run.mainIds.includes(id)).length > 0 && <> Tu as encore <b>{run.flagged.filter((id) => run.mainIds.includes(id)).length} question(s) marquée(s)</b> 🚩.</>}</p>
                <div className="row">
                  <button className="btn btn-ghost" onClick={() => setModal(null)}>Rester ici</button>
                  <button className="btn" onClick={() => { setModal(null); patch({ section: 'case', idx: 0 }); window.scrollTo(0, 0); }}>Oui, continuer</button>
                </div>
              </>
            ) : (
              <>
                <h3>Terminer l'examen ?</h3>
                <p>{unanswered > 0 ? <>Il reste <b>{unanswered} question(s) sans réponse</b>. À l'examen, une réponse au hasard vaut mieux que rien !</> : 'Tu as répondu à toutes les questions. Bravo 💪'}</p>
                <div className="row">
                  <button className="btn btn-ghost" onClick={() => setModal(null)}>Continuer</button>
                  <button className="btn" onClick={() => { submitted.current = true; onSubmit(run); }}>Voir mon score</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ExamResult({ exam, onRestart }) {
  const [filter, setFilter] = useState('wrong');
  const passed = exam.score >= 700;
  const shown = exam.ids.filter((id) => {
    const ok = isCorrect(questionById[id], exam.answers[id]);
    return filter === 'all' || (filter === 'wrong' && !ok) || (filter === 'flagged' && exam.flagged?.includes(id));
  });

  return (
    <div className="page">
      {passed && <Confetti count={80} />}
      <div className={`card summary ${passed ? 'pass' : 'fail'}`}>
        <h1>{passed ? 'Réussi ! 🏆' : exam.score >= 550 ? 'Presque ! Tu y es presque 💜' : 'C\'est un entraînement, on progresse 💜'}</h1>
        <div className="big-score">{exam.score}<small>/1000</small></div>
        <p>{exam.ok} bonnes réponses sur {exam.total} · {Math.round(exam.durationSec / 60)} minutes</p>
        <p className="end-msg">{endMessage(exam.ok / exam.total)}</p>
        {['D1', 'D2', 'D3'].map((d) => exam.byDomain[d] && (
          <Bar key={d} label={`${d} · ${DOMAINS[d]}`} pct={exam.byDomain[d].ok / exam.byDomain[d].total}
            sub={`${exam.byDomain[d].ok}/${exam.byDomain[d].total}`} />
        ))}
        <div className="row">
          <button className="btn" onClick={onRestart}>Nouvel examen blanc</button>
          <Link className="btn btn-ghost" to="/erreurs">Réviser mes erreurs</Link>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h2>Correction</h2>
          <div className="chips">
            {[['wrong', 'Mes erreurs'], ['flagged', 'Marquées 🚩'], ['all', 'Toutes']].map(([k, l]) => (
              <button key={k} className={`chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>{l}</button>
            ))}
          </div>
        </div>
        {shown.length === 0 && <p className="muted">Rien à afficher ici 🎉</p>}
      </div>
      {shown.map((id) => (
        <QuestionCard key={id} q={questionById[id]} response={exam.answers[id]} onChange={() => {}} revealed number={exam.ids.indexOf(id) + 1} total={exam.ids.length} />
      ))}
    </div>
  );
}
