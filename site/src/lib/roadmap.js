// Génère la feuille de route personnalisée, du jour du diagnostic jusqu'à la veille de l'examen.
import { addDays, daysBetween } from './dates.js';

export const LEVELS = {
  weak: { label: 'À travailler en priorité', units: 3 },
  medium: { label: 'À consolider', units: 2 },
  strong: { label: 'Déjà solide', units: 1 },
};

export function categorize(pct) {
  if (pct == null) return 'medium';
  if (pct < 0.5) return 'weak';
  if (pct < 0.8) return 'medium';
  return 'strong';
}

function chapterTasks(ch, level) {
  const t = (kind, label, route) => ({ kind, ch: ch.id, label, route });
  const name = `Ch.${ch.id} ${ch.title}`;
  if (level === 'weak') {
    return [
      t('read', `Lire le cours : ${name}`, `/cours/${ch.id}`),
      t('flash', `Flashcards du chapitre ${ch.id}`, `/flashcards?ch=${ch.id}`),
      t('practice', `15 questions d'entraînement, chapitre ${ch.id}`, `/entrainement?ch=${ch.id}&n=15`),
    ];
  }
  if (level === 'medium') {
    return [
      t('fiche', `Fiche synthèse + pièges : ${name}`, `/cours/${ch.id}?onglet=fiche`),
      t('practice', `10 questions, chapitre ${ch.id}`, `/entrainement?ch=${ch.id}&n=10`),
    ];
  }
  return [
    t('fiche', `Relecture rapide de la fiche : ${name}`, `/cours/${ch.id}?onglet=fiche`),
    t('practice', `5 questions de vérification, chapitre ${ch.id}`, `/entrainement?ch=${ch.id}&n=5`),
  ];
}

/**
 * @param {object} p
 * @param {string} p.startDate  YYYY-MM-DD, premier jour du plan
 * @param {string} p.examDate   YYYY-MM-DD, jour de l'examen (non inclus dans le plan)
 * @param {Array}  p.chapters   [{id, title}]
 * @param {object} p.scores     {chapterId: pct (0..1) | null}
 */
export function generateRoadmap({ startDate, examDate, chapters, scores }) {
  const n = daysBetween(startDate, examDate); // nombre de jours disponibles avant l'examen
  if (n <= 0) return { days: [], ranking: [] };

  const ranking = chapters
    .map((c) => ({ ...c, pct: scores?.[c.id] ?? null, level: categorize(scores?.[c.id] ?? null) }))
    .sort((a, b) => (a.pct ?? 0.6) - (b.pct ?? 0.6));

  const kinds = new Array(n).fill('chapters');
  if (n >= 3) kinds[n - 1] = 'final';
  if (n >= 4) kinds[n - 2] = 'exam';
  if (n >= 7) kinds[Math.floor(n * 0.6)] = 'exam';
  const chapterDayIdx = kinds.map((k, i) => (k === 'chapters' ? i : -1)).filter((i) => i >= 0);

  const totalUnits = ranking.reduce((s, c) => s + LEVELS[c.level].units, 0);
  const capacity = Math.max(3, Math.ceil(totalUnits / Math.max(1, chapterDayIdx.length)));

  // Remplissage glouton : les chapitres les plus faibles d'abord.
  const buckets = chapterDayIdx.map(() => []);
  let b = 0;
  let used = 0;
  for (const c of ranking) {
    const u = LEVELS[c.level].units;
    if (used + u > capacity && used > 0 && b < buckets.length - 1) { b += 1; used = 0; }
    buckets[b].push(c);
    used += u;
  }

  let examCount = 0;
  const days = kinds.map((kind, i) => {
    const date = addDays(startDate, i);
    let tasks = [];
    let title;
    if (kind === 'chapters') {
      const bucket = buckets[chapterDayIdx.indexOf(i)] || [];
      if (bucket.length) {
        title = bucket.length === 1 ? `Focus : ${bucket[0].title}` : `Chapitres ${bucket.map((c) => c.id).join(', ')}`;
        tasks = bucket.flatMap((c) => chapterTasks(c, c.level));
      } else {
        title = 'Révision mixte';
        tasks = [{ kind: 'practice', label: '20 questions mélangées, tous chapitres', route: '/entrainement?n=20' }];
      }
    } else if (kind === 'exam') {
      examCount += 1;
      title = `Examen blanc n°${examCount}`;
      tasks = [
        { kind: 'exam', label: 'Examen blanc complet, en conditions réelles', route: '/examen' },
        { kind: 'review', label: 'Relire la correction et les « À retenir » des erreurs', route: '/examen' },
      ];
    } else {
      title = 'Veille de l\'examen : on révise léger';
      tasks = [
        { kind: 'fiche', label: 'Relire les fiches synthèse des chapitres faibles', route: '/cours' },
        { kind: 'flash', label: 'Flashcards : un dernier tour', route: '/flashcards' },
        { kind: 'rest', label: 'Se coucher tôt. Tu es prête. 💜', route: '/' },
      ];
    }
    if (i > 0 && kind !== 'final') {
      tasks.push({ kind: 'mistakes', label: 'Carnet d\'erreurs : les questions à revoir aujourd\'hui', route: '/erreurs' });
    }
    return { date, kind, title, tasks: tasks.map((t, k) => ({ ...t, id: `${date}-${k}` })) };
  });

  return { days, ranking: ranking.map(({ id, title, pct, level }) => ({ id, title, pct, level })) };
}
