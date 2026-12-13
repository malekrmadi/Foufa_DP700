// Progression de Foufa, sauvegardée dans le navigateur (localStorage).
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { todayISO, addDays } from './dates.js';

const KEY = 'foufa-dp700-v1';
// Répétition espacée (jours avant de revoir) pour les boîtes 1 → 4. Boîte 5 = maîtrisé.
const INTERVALS = [0, 0, 1, 3, 7];

const EMPTY = {
  v: 1,
  attempts: {},   // qid → [{t, ok, src}]
  leitner: {},    // qid → {box, due}  (carnet d'erreurs)
  flash: {},      // cardId → {box, due}
  diagnostic: null,
  roadmap: null,
  done: {},       // taskId → true
  exams: [],
  read: {},       // chapterId → true
  activeDays: [],
};

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

const Ctx = createContext(null);

export function ProgressProvider({ children }) {
  const [state, setState] = useState(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* stockage plein ou privé */ }
  }, [state]);

  const update = useCallback((fn) => setState((s) => {
    const next = fn(s);
    const today = todayISO();
    if (next !== s && !next.activeDays.includes(today)) next.activeDays = [...next.activeDays, today];
    return next;
  }), []);

  const api = useMemo(() => ({
    state,

    /** Enregistre une réponse. guessed = bonne réponse « au hasard » : on la revoit quand même. */
    recordAnswer(qid, ok, src = 'practice', guessed = false) {
      update((s) => {
        const list = [...(s.attempts[qid] || []), { t: Date.now(), ok, src }].slice(-10);
        const leitner = { ...s.leitner };
        const today = todayISO();
        if (!ok || guessed) {
          leitner[qid] = { box: 1, due: today };
        } else if (leitner[qid]) {
          const box = leitner[qid].box + 1;
          if (box >= 5) delete leitner[qid];
          else leitner[qid] = { box, due: addDays(today, INTERVALS[box]) };
        }
        return { ...s, attempts: { ...s.attempts, [qid]: list }, leitner };
      });
    },

    reviewFlash(cardId, knew) {
      update((s) => {
        const cur = s.flash[cardId]?.box || 1;
        const box = knew ? Math.min(cur + 1, 5) : 1;
        const due = box >= 5 ? addDays(todayISO(), 14) : addDays(todayISO(), INTERVALS[box]);
        return { ...s, flash: { ...s.flash, [cardId]: { box, due } } };
      });
    },

    saveDiagnostic(diagnostic, roadmap) {
      update((s) => ({ ...s, diagnostic, roadmap, done: {} }));
    },

    setRoadmap(roadmap) {
      update((s) => ({ ...s, roadmap }));
    },

    toggleTask(taskId) {
      update((s) => {
        const done = { ...s.done };
        if (done[taskId]) delete done[taskId]; else done[taskId] = true;
        return { ...s, done };
      });
    },

    addExam(exam) {
      update((s) => ({ ...s, exams: [...s.exams, exam] }));
    },

    markRead(chId) {
      update((s) => ({ ...s, read: { ...s.read, [chId]: true } }));
    },

    exportData() {
      return JSON.stringify(state, null, 2);
    },

    importData(json) {
      const data = JSON.parse(json);
      if (!data || data.v !== 1) throw new Error('Fichier de sauvegarde invalide');
      setState({ ...EMPTY, ...data });
    },

    resetAll() {
      setState(EMPTY);
    },
  }), [state, update]);

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useProgress() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useProgress doit être utilisé dans ProgressProvider');
  return ctx;
}

/** Questions du carnet d'erreurs à revoir aujourd'hui (ou avant). */
export function dueMistakes(leitner) {
  const today = todayISO();
  return Object.entries(leitner).filter(([, v]) => v.due <= today).map(([id]) => id);
}

/** Série de jours actifs consécutifs jusqu'à aujourd'hui (ou hier). */
export function dayStreak(activeDays) {
  const set = new Set(activeDays);
  let d = set.has(todayISO()) ? todayISO() : addDays(todayISO(), -1);
  let n = 0;
  while (set.has(d)) { n += 1; d = addDays(d, -1); }
  return n;
}
