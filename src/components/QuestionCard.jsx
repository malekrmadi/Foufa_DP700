import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Markdown, InlineMd } from './Markdown.jsx';
import { chapterById, caseById } from '../lib/content.js';
import { answerLabel, shuffle } from '../lib/scoring.js';
import { TYPE_LABELS, LEVEL_LABELS } from '../lib/select.js';

/**
 * Affiche une question, recueille la réponse et, une fois `revealed`, la correction détaillée.
 */
export function QuestionCard({ q, response, onChange, revealed, number, total, flagged, onFlag, showCase = true }) {
  // Pour les questions d'ordre, l'ordre affiché est la réponse : on part d'un ordre mélangé.
  useEffect(() => {
    if (q.mode === 'order' && !response) onChange(shuffle(q.options.map((o) => o.key)));
  }, [q.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const ch = chapterById[q.chapter];
  const study = q.caseId ? caseById[q.caseId] : null;

  return (
    <article className="qcard">
      <header className="qcard-head">
        <div className="badges">
          {number != null && <span className="badge badge-num">Question {number}{total ? ` / ${total}` : ''}</span>}
          <span className="badge">Ch.{q.chapter} · {ch?.title}</span>
          <span className="badge badge-soft">{TYPE_LABELS[q.type] || q.type}</span>
          <span className={`badge level-${q.level}`}>{LEVEL_LABELS[q.level]}</span>
          {study && <span className="badge badge-case">Étude de cas</span>}
        </div>
        {onFlag && (
          <button type="button" className={`flag ${flagged ? 'on' : ''}`} onClick={onFlag} title="Marquer pour y revenir">
            {flagged ? '🚩 Marquée' : '🏳️ Marquer'}
          </button>
        )}
      </header>

      {study && showCase && (
        <details className="case-box">
          <summary>📋 Étude de cas : {study.title} (cliquer pour lire le scénario)</summary>
          <Markdown>{study.context}</Markdown>
        </details>
      )}

      <div className="stem"><Markdown>{q.stem}</Markdown></div>

      <ResponseInput q={q} response={response} onChange={onChange} revealed={revealed} />

      {revealed && <Correction q={q} response={response} />}
    </article>
  );
}

function ResponseInput({ q, response, onChange, revealed }) {
  const set = (v) => !revealed && onChange(v);
  const good = q.answer;

  if (q.mode === 'single' || q.mode === 'multi') {
    const multi = q.mode === 'multi';
    const chosen = multi ? response || [] : response ? [response] : [];
    const toggle = (key) => {
      if (!multi) return set(key);
      if (chosen.includes(key)) return set(chosen.filter((k) => k !== key));
      if (chosen.length >= good.length) return set([...chosen.slice(1), key]);
      return set([...chosen, key]);
    };
    return (
      <div className="options">
        {multi && <p className="hint">Sélectionne <b>{good.length}</b> réponses.</p>}
        {q.options.map((o) => {
          const isChosen = chosen.includes(o.key);
          const isGood = good.includes(o.key);
          const cls = revealed ? (isGood ? 'good' : isChosen ? 'bad' : 'dim') : isChosen ? 'chosen' : '';
          return (
            <button type="button" key={o.key} className={`option ${cls}`} onClick={() => toggle(o.key)} disabled={revealed}>
              <span className={`opt-key ${multi ? 'square' : ''}`}>{o.key}</span>
              <span className="opt-text"><InlineMd>{o.text}</InlineMd></span>
              {revealed && isGood && <span className="opt-mark">✓</span>}
              {revealed && isChosen && !isGood && <span className="opt-mark">✗</span>}
            </button>
          );
        })}
      </div>
    );
  }

  if (q.mode === 'yesno') {
    const r = response || [];
    return (
      <div className="yesno">
        {q.statements.map((s, i) => (
          <div key={s.n} className={`yn-row ${revealed ? (r[i] === good[i] ? 'good' : 'bad') : ''}`}>
            <span className="yn-text"><b>{s.n}.</b> <InlineMd>{s.text}</InlineMd></span>
            <span className="yn-btns">
              {['Oui', 'Non'].map((v) => (
                <button type="button" key={v} disabled={revealed}
                  className={`yn ${r[i] === v ? 'chosen' : ''} ${revealed && good[i] === v ? 'is-good' : ''}`}
                  onClick={() => { const next = [...q.statements.map((_, k) => r[k] || '')]; next[i] = v; set(next); }}>
                  {v}
                </button>
              ))}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (q.mode === 'order') {
    const order = response || [];
    const byKey = Object.fromEntries(q.options.map((o) => [o.key, o.text]));
    const move = (i, d) => {
      const next = [...order];
      [next[i], next[i + d]] = [next[i + d], next[i]];
      set(next);
    };
    return (
      <div className="order">
        <p className="hint">Remets les étapes dans le bon ordre avec les flèches ↑ ↓</p>
        {order.map((k, i) => (
          <div key={k} className={`order-row ${revealed ? (good[i] === k ? 'good' : 'bad') : ''}`}>
            <span className="order-pos">{i + 1}</span>
            <span className="opt-text"><InlineMd>{byKey[k]}</InlineMd></span>
            {!revealed && (
              <span className="order-btns">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Monter">↑</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === order.length - 1} aria-label="Descendre">↓</button>
              </span>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (q.mode === 'blanks') {
    const r = response || {};
    return (
      <div className="blanks">
        {q.blanks.map((b) => (
          <label key={b.n} className={`blank-row ${revealed ? (r[b.n] === good[b.n] ? 'good' : 'bad') : ''}`}>
            <span className="blank-label">[{b.n}]</span>
            <select value={r[b.n] || ''} disabled={revealed} onChange={(e) => set({ ...r, [b.n]: e.target.value })}>
              <option value="">— choisir —</option>
              {b.options.map((o) => <option key={o.key} value={o.key}>{o.key}. {o.text.replaceAll('`', '')}</option>)}
            </select>
          </label>
        ))}
      </div>
    );
  }
  return null;
}

function Correction({ q }) {
  return (
    <section className="correction">
      <p className="good-answer">Bonne réponse : <b>{answerLabel(q)}</b></p>
      <ul className="justifs">
        {q.justifications.map((j, i) => (
          <li key={i} className={j.ok === true ? 'ok' : j.ok === false ? 'ko' : ''}><InlineMd>{j.text}</InlineMd></li>
        ))}
      </ul>
      {q.takeaway && <div className="takeaway">💡 <b>À retenir :</b> <InlineMd>{q.takeaway}</InlineMd></div>}
      <div className="course-links">
        📖 Revoir le cours :{' '}
        {q.refs.map((r, i) => (
          <Link key={i} to={`/cours/${r.ch}?s=${r.sec}`}>
            Ch.{r.ch} §{r.sec} {chapterById[r.ch]?.sections.find((s) => s.sec === r.sec)?.title || ''}
          </Link>
        ))}
      </div>
    </section>
  );
}
