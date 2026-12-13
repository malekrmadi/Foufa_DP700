import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useProgress, dueMistakes } from '../lib/store.jsx';
import { questionById, chapterById } from '../lib/content.js';
import { shuffle } from '../lib/scoring.js';
import { formatLong } from '../lib/dates.js';
import { QuizSession } from '../components/QuizSession.jsx';

const BOX_LABEL = { 1: 'À revoir', 2: 'En cours', 3: 'Presque', 4: 'Bientôt maîtrisée' };

export function Mistakes() {
  const { state } = useProgress();
  const [session, setSession] = useState(null);
  const due = dueMistakes(state.leitner).filter((id) => questionById[id]);
  const all = Object.entries(state.leitner).filter(([id]) => questionById[id]);

  if (session) {
    return (
      <div className="page">
        <button className="back linklike" onClick={() => setSession(null)}>← Carnet d'erreurs</button>
        <QuizSession questions={session} src="review" title="Révision du carnet" onRestart={() => setSession(null)} />
      </div>
    );
  }

  return (
    <div className="page">
      <h1>📒 Mon carnet d'erreurs</h1>
      <p className="muted">Chaque question ratée (ou devinée) arrive ici. Elle revient à intervalles de plus en plus longs (aujourd'hui, puis 1 jour, 3 jours, 7 jours). Après 4 bonnes réponses d'affilée, elle est maîtrisée et quitte le carnet. 🎓</p>

      <div className="card cta">
        {due.length ? (
          <>
            <h2>{due.length} question(s) à revoir aujourd'hui</h2>
            <p>Ce sont tes erreurs passées : les transformer en réussites, c'est le moyen le plus efficace de gagner des points.</p>
            <button className="btn btn-big" onClick={() => setSession(shuffle(due.map((id) => questionById[id])))}>Réviser maintenant 💪</button>
          </>
        ) : (
          <>
            <h2>Rien à revoir aujourd'hui 🎉</h2>
            <p>{all.length ? 'Tes prochaines révisions sont programmées. Profites-en pour avancer dans ton parcours !' : 'Ton carnet est vide pour l\'instant. Lance un entraînement : les erreurs viendront s\'y ranger toutes seules.'}</p>
            <Link className="btn" to="/entrainement">Aller à l'entraînement</Link>
          </>
        )}
      </div>

      {all.length > 0 && (
        <div className="card">
          <h2>Tout le carnet ({all.length})</h2>
          <table className="list-table">
            <thead><tr><th>Question</th><th>Chapitre</th><th>Étape</th><th>Prochaine révision</th></tr></thead>
            <tbody>
              {all.sort((a, b) => a[1].due.localeCompare(b[1].due)).map(([id, v]) => {
                const q = questionById[id];
                return (
                  <tr key={id}>
                    <td>{id}</td>
                    <td><Link to={`/cours/${q.chapter}`}>Ch.{q.chapter} {chapterById[q.chapter]?.title}</Link></td>
                    <td><span className={`box box-${v.box}`}>{'●'.repeat(v.box)}{'○'.repeat(4 - v.box)}</span> {BOX_LABEL[v.box]}</td>
                    <td>{formatLong(v.due)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
