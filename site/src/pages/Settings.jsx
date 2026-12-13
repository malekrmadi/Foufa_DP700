import { useRef, useState } from 'react';
import { useProgress } from '../lib/store.jsx';
import { todayISO } from '../lib/dates.js';

export function Settings() {
  const { exportData, importData, resetAll } = useProgress();
  const fileRef = useRef(null);
  const [msg, setMsg] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `foufa-dp700-sauvegarde-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg('Sauvegarde téléchargée ✅');
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      importData(await file.text());
      setMsg('Progression restaurée ✅');
    } catch (err) {
      setMsg(`Impossible de lire ce fichier : ${err.message}`);
    }
    e.target.value = '';
  };

  return (
    <div className="page">
      <h1>⚙️ Sauvegarde</h1>
      <div className="card">
        <h2>Où est enregistrée ma progression ?</h2>
        <p>Dans ce navigateur, sur cet appareil. Elle reste là si tu fermes la page.
          Pour changer d'appareil (ordinateur → téléphone) ou par sécurité, télécharge une sauvegarde puis importe-la sur l'autre appareil.</p>
        <div className="row">
          <button className="btn" onClick={download}>⬇️ Télécharger ma sauvegarde</button>
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>⬆️ Importer une sauvegarde</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={upload} />
        </div>
        {msg && <p className="note">{msg}</p>}
      </div>
      <div className="card danger">
        <h2>Tout recommencer</h2>
        <p>Efface toute la progression : réponses, test de positionnement, feuille de route, examens blancs.</p>
        {!confirmReset
          ? <button className="btn btn-ko" onClick={() => setConfirmReset(true)}>Tout effacer…</button>
          : (
            <div className="row">
              <span>Sûre ? C'est définitif.</span>
              <button className="btn btn-ghost" onClick={() => setConfirmReset(false)}>Annuler</button>
              <button className="btn btn-ko" onClick={() => { resetAll(); setConfirmReset(false); setMsg('Progression effacée.'); }}>Oui, tout effacer</button>
            </div>
          )}
      </div>
    </div>
  );
}
