import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { QuestionCard } from './QuestionCard.jsx';
import { isAnswered, isCorrect } from '../lib/scoring.js';
import { cheer, endMessage } from '../lib/encouragement.js';
import { useProgress } from '../lib/store.jsx';
import { Confetti } from './Confetti.jsx';

/** Session d'entraînement avec correction immédiate et encouragements. */
export function QuizSession({ questions, src = 'practice', onRestart, title }) {
  const { recordAnswer } = useProgress();
  const [i, setI] = useState(0);
  const [response, setResponse] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [guessed, setGuessed] = useState(false);
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState(null);
  const [streak, setStreak] = useState(0);
  const [party, setParty] = useState(0);
  const topRef = useRef(null);
  const cheerRef = useRef(null);

  // Après validation, on fait défiler jusqu'au message pour qu'il soit toujours vu.
  useEffect(() => {
    if (message) cheerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [message]);

  if (!questions.length) {
    return (
      <div className="card empty">
        <p>Aucune question ne correspond à ces critères 🙈</p>
        {onRestart && <button className="btn" onClick={onRestart}>Changer les critères</button>}
      </div>
    );
  }

  const done = i >= questions.length;
  if (done) {
    const ok = results.filter((r) => r.ok).length;
    const pct = ok / results.length;
    return (
      <div className="card summary">
        {pct >= 0.7 && <Confetti key="end" />}
        <h2>{title ? `${title} : terminé !` : 'Session terminée !'}</h2>
        <div className="big-score">{ok} / {results.length}</div>
        <p className="end-msg">{endMessage(pct)}</p>
        <ul className="recap">
          {results.map((r) => (
            <li key={r.q.id} className={r.ok ? 'ok' : 'ko'}>
              {r.ok ? '✅' : '❌'} {r.q.id} · Ch.{r.q.chapter} : <Link to={`/cours/${r.q.refs[0]?.ch}?s=${r.q.refs[0]?.sec}`}>revoir le cours</Link>
            </li>
          ))}
        </ul>
        <div className="row">
          {onRestart && <button className="btn" onClick={onRestart}>Nouvelle session</button>}
          <Link className="btn btn-ghost" to="/erreurs">Carnet d'erreurs</Link>
          <Link className="btn btn-ghost" to="/">Accueil</Link>
        </div>
      </div>
    );
  }

  const q = questions[i];
  const canValidate = isAnswered(q, response);

  const validate = () => {
    const ok = isCorrect(q, response);
    recordAnswer(q.id, ok, src, guessed);
    setRevealed(true);
    setResults((r) => [...r, { q, ok }]);
    const nextStreak = ok ? streak + 1 : 0;
    setStreak(nextStreak);
    const streakMsg = ok ? cheer.streak(nextStreak) : null;
    if (streakMsg) setParty((p) => p + 1);
    setMessage({ ok, text: streakMsg || (ok ? cheer.correct() : cheer.wrong()), guessed: ok && guessed });
  };

  const next = () => {
    setI(i + 1);
    setResponse(null);
    setRevealed(false);
    setGuessed(false);
    setMessage(null);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div ref={topRef}>
      {party > 0 && <Confetti key={party} />}
      <div className="progress-line">
        <div className="bar"><div style={{ width: `${(i / questions.length) * 100}%` }} /></div>
        <span>{i + 1} / {questions.length}</span>
        {streak >= 2 && <span className="streak">🔥 {streak}</span>}
      </div>

      <QuestionCard key={q.id} q={q} response={response} onChange={setResponse} revealed={revealed}
        number={i + 1} total={questions.length} />

      {message && (
        <div ref={cheerRef} className={`cheer ${message.ok ? 'cheer-ok' : 'cheer-ko'}`}>
          {message.text}
          {message.guessed && <small> Tu as dit avoir deviné : on la reverra dans ton carnet pour être sûre 😉</small>}
        </div>
      )}

      <div className="actions sticky-actions">
        {!revealed ? (
          <>
            <label className="guess">
              <input type="checkbox" checked={guessed} onChange={(e) => setGuessed(e.target.checked)} /> J'ai deviné 🤔
            </label>
            <button className="btn" disabled={!canValidate} onClick={validate}>Valider</button>
          </>
        ) : (
          <button className="btn" onClick={next}>{i + 1 < questions.length ? 'Question suivante →' : 'Voir mon résultat'}</button>
        )}
      </div>
    </div>
  );
}
