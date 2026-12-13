// Correction des réponses, quel que soit le type de question.

const sameArray = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]);

export function isAnswered(q, response) {
  if (response == null) return false;
  switch (q.mode) {
    case 'single': return typeof response === 'string' && response.length > 0;
    case 'multi': return Array.isArray(response) && response.length === q.answer.length;
    case 'yesno': return Array.isArray(response) && response.length === q.answer.length && response.every(Boolean);
    case 'order': return Array.isArray(response) && response.length === q.answer.length;
    case 'blanks': return Object.keys(q.answer).every((k) => response[k]);
    default: return false;
  }
}

export function isCorrect(q, response) {
  if (!isAnswered(q, response)) return false;
  switch (q.mode) {
    case 'single': return response === q.answer[0];
    case 'multi': return sameArray([...response].sort(), [...q.answer].sort());
    case 'yesno': return sameArray(response, q.answer);
    case 'order': return sameArray(response, q.answer);
    case 'blanks': return Object.keys(q.answer).every((k) => response[k] === q.answer[k]);
    default: return false;
  }
}

/** Libellé lisible de la bonne réponse. */
export function answerLabel(q) {
  switch (q.mode) {
    case 'order': return q.answer.join(' → ');
    case 'blanks': return Object.entries(q.answer).map(([k, v]) => `[${k}] = ${v}`).join(', ');
    default: return q.answer.join(', ');
  }
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Score sur 1000 (approximation du score Microsoft, réussite à 700). */
export function scoreOutOf1000(correct, total) {
  return total ? Math.round((correct / total) * 1000) : 0;
}

/**
 * Maîtrise par chapitre à partir de l'historique des tentatives.
 * On garde la dernière tentative de chaque question : c'est le niveau actuel.
 */
export function masteryByChapter(attempts, questionById, chapterIds) {
  const res = Object.fromEntries(chapterIds.map((id) => [id, { ok: 0, seen: 0 }]));
  for (const [qid, list] of Object.entries(attempts || {})) {
    const q = questionById[qid];
    if (!q || !list?.length || !res[q.chapter]) continue;
    res[q.chapter].seen += 1;
    if (list[list.length - 1].ok) res[q.chapter].ok += 1;
  }
  for (const r of Object.values(res)) r.pct = r.seen ? r.ok / r.seen : null;
  return res;
}

/** Score de préparation estimé /1000 : moyenne des maîtrises par domaine (1/3 chacun). */
export function readiness(mastery, chapters) {
  const byDomain = {};
  for (const c of chapters) {
    const m = mastery[c.id];
    if (!m || m.pct == null) continue;
    (byDomain[c.domain] ||= []).push(m.pct);
  }
  const domains = ['D1', 'D2', 'D3'];
  const vals = domains.map((d) => (byDomain[d]?.length ? byDomain[d].reduce((a, b) => a + b, 0) / byDomain[d].length : null));
  const known = vals.filter((v) => v != null);
  if (!known.length) return null;
  // un domaine jamais travaillé compte pour 0 : on ne se surestime pas
  return Math.round((vals.reduce((a, v) => a + (v ?? 0), 0) / 3) * 1000);
}
