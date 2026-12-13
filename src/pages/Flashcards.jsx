import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { chapters, chapterById, allFlashcards } from '../lib/content.js';
import { useProgress } from '../lib/store.jsx';
import { shuffle } from '../lib/scoring.js';
import { todayISO } from '../lib/dates.js';
import { InlineMd } from '../components/Markdown.jsx';
import { PERSONAL } from '../config/personal.js';

export function Flashcards() {
  const [params] = useSearchParams();
  return <FlashInner key={params.toString()} preCh={params.get('ch')} />;
}

function FlashInner({ preCh }) {
  const { state, reviewFlash } = useProgress();
  const [ch, setCh] = useState(preCh || '');
  const [onlyDue, setOnlyDue] = useState(false);
  const [deck, setDeck] = useState(null);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);

  const today = todayISO();
  const pool = allFlashcards.filter((c) => (!ch || c.chapter === ch) && (!onlyDue || !state.flash[c.id] || state.flash[c.id].due <= today));
  const start = () => { setDeck(shuffle(pool)); setI(0); setFlipped(false); setKnown(0); };

  if (!deck) {
    const mastered = allFlashcards.filter((c) => state.flash[c.id]?.box >= 4).length;
    return (
      <div className="page">
        <h1>🃏 Flashcards</h1>
        <p className="muted">Parfait pour 5 minutes dans le métro ou avant de dormir. Retourne la carte, puis dis honnêtement si tu savais : les cartes ratées reviennent plus souvent.</p>
        <div className="card">
          <p><b>{mastered}</b> / {allFlashcards.length} cartes maîtrisées</p>
          <div className="bar"><div style={{ width: `${(mastered / allFlashcards.length) * 100}%` }} /></div>
          <label className="field">Chapitre
            <select value={ch} onChange={(e) => setCh(e.target.value)}>
              <option value="">Tous les chapitres (mélange)</option>
              {chapters.map((c) => <option key={c.id} value={c.id}>Ch.{c.id} {c.title}</option>)}
            </select>
          </label>
          <label className="check-line"><input type="checkbox" checked={onlyDue} onChange={(e) => setOnlyDue(e.target.checked)} /> Seulement les cartes à revoir aujourd'hui</label>
          <button className="btn btn-big" disabled={!pool.length} onClick={start}>Commencer ({pool.length} cartes)</button>
        </div>
      </div>
    );
  }

  if (i >= deck.length) {
    return (
      <div className="page">
        <div className="card summary">
          <h2>Paquet terminé ! 🎉</h2>
          <div className="big-score">{known} / {deck.length}</div>
          <p className="end-msg">{known / deck.length >= 0.8 ? `Ta mémoire est en feu, ${PERSONAL.nickname} 🔥` : 'Les cartes ratées reviendront bientôt. La répétition, c\'est magique 💜'}</p>
          <div className="row">
            <button className="btn" onClick={start}>Recommencer</button>
            <button className="btn btn-ghost" onClick={() => setDeck(null)}>Changer de paquet</button>
          </div>
        </div>
      </div>
    );
  }

  const card = deck[i];
  const answer = (knew) => { reviewFlash(card.id, knew); if (knew) setKnown((k) => k + 1); setFlipped(false); setI(i + 1); };

  return (
    <div className="page">
      <button className="back linklike" onClick={() => setDeck(null)}>← Paquets</button>
      <div className="progress-line">
        <div className="bar"><div style={{ width: `${(i / deck.length) * 100}%` }} /></div>
        <span>{i + 1} / {deck.length}</span>
      </div>
      <div className={`flashcard ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(!flipped)} role="button" tabIndex={0}
        onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setFlipped(!flipped)}>
        <div className="fc-inner">
          <div className="fc-face fc-front">
            <span className="fc-ch">Ch.{card.chapter} · {chapterById[card.chapter]?.title}</span>
            <p><InlineMd>{card.front}</InlineMd></p>
            <span className="fc-hint">Touche pour retourner</span>
          </div>
          <div className="fc-face fc-back">
            <p><InlineMd>{card.back}</InlineMd></p>
          </div>
        </div>
      </div>
      {flipped && (
        <div className="actions center">
          <button className="btn btn-ko" onClick={() => answer(false)}>😅 À revoir</button>
          <button className="btn btn-ok" onClick={() => answer(true)}>😎 Je savais</button>
        </div>
      )}
    </div>
  );
}
