// Sélection des questions pour le diagnostic, l'entraînement et l'examen blanc.
import { shuffle } from './scoring.js';

const TYPE_GROUP = { QCU: 'QCU', CODE: 'CODE', QCM: 'QCM', 'OUI-NON': 'OUI-NON', ORDRE: 'ORDRE' };

/** Diagnostic : 2 questions par chapitre (niveau 2 en priorité), dans un ordre mélangé. */
export function pickDiagnostic(regular, perChapter = 2) {
  const byCh = {};
  for (const q of regular) (byCh[q.chapter] ||= []).push(q);
  const picked = [];
  for (const list of Object.values(byCh)) {
    const sorted = shuffle(list).sort((a, b) => Math.abs(a.level - 2) - Math.abs(b.level - 2));
    picked.push(...sorted.slice(0, perChapter));
  }
  return shuffle(picked);
}

/**
 * Entraînement.
 * source : 'all' | 'new' (jamais vues) | 'wrong' (dernière tentative ratée)
 */
export function pickPractice(pool, { chapters, levels, types, n, source }, attempts = {}) {
  let list = pool.filter((q) =>
    (!chapters?.length || chapters.includes(q.chapter)) &&
    (!levels?.length || levels.includes(q.level)) &&
    (!types?.length || types.includes(TYPE_GROUP[q.type] || q.type)));
  if (source === 'new') list = list.filter((q) => !attempts[q.id]?.length);
  if (source === 'wrong') list = list.filter((q) => attempts[q.id]?.length && !attempts[q.id].at(-1).ok);
  // les questions jamais vues passent en premier, puis le reste
  const fresh = shuffle(list.filter((q) => !attempts[q.id]?.length));
  const seen = shuffle(list.filter((q) => attempts[q.id]?.length));
  const ordered = [...fresh, ...seen];
  return n ? ordered.slice(0, n) : ordered;
}

/** Examen blanc : ~44 questions réparties par domaine + 1 étude de cas en section finale. */
export function pickExam(regular, cases, total = 50) {
  const study = shuffle(cases)[0];
  const caseQs = study ? study.questions : [];
  const remaining = Math.max(0, total - caseQs.length);
  const perDomain = { D1: Math.round(remaining / 3), D2: Math.round(remaining / 3) };
  perDomain.D3 = remaining - perDomain.D1 - perDomain.D2;
  const main = [];
  for (const d of ['D1', 'D2', 'D3']) {
    main.push(...shuffle(regular.filter((q) => q.domain === d)).slice(0, perDomain[d]));
  }
  return { main: shuffle(main), caseStudy: study || null, caseQuestions: caseQs };
}

export const TYPE_LABELS = {
  QCU: 'Choix unique',
  QCM: 'Choix multiples',
  'OUI-NON': 'Oui / Non',
  ORDRE: 'Remettre dans l\'ordre',
  CODE: 'Compléter le code',
};

export const LEVEL_LABELS = { 1: 'Fondamental', 2: 'Intermédiaire', 3: 'Niveau examen' };
