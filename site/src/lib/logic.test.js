import { describe, it, expect } from 'vitest';
import { parseQuestionBlock, parseAnswer, parseRefs } from './parser.js';
import { isCorrect, masteryByChapter, readiness } from './scoring.js';
import { generateRoadmap, categorize } from './roadmap.js';
import { daysBetween, addDays } from './dates.js';

describe('parser', () => {
  it('lit les références de cours multi-chapitres', () => {
    expect(parseRefs('02 §2.3, 03 §3.2, §3.4')).toEqual([
      { ch: '02', sec: '2.3' }, { ch: '03', sec: '3.2' }, { ch: '03', sec: '3.4' },
    ]);
    expect(parseRefs('11 §11.1')).toEqual([{ ch: '11', sec: '11.1' }]);
  });

  it('reconnaît chaque format de réponse', () => {
    expect(parseAnswer('B', 'QCU')).toEqual({ mode: 'single', answer: ['B'] });
    expect(parseAnswer('A, B', 'QCM')).toEqual({ mode: 'multi', answer: ['A', 'B'] });
    expect(parseAnswer('Oui, Non, Oui', 'OUI-NON')).toEqual({ mode: 'yesno', answer: ['Oui', 'Non', 'Oui'] });
    expect(parseAnswer('B → D → C → A', 'ORDRE')).toEqual({ mode: 'order', answer: ['B', 'D', 'C', 'A'] });
    expect(parseAnswer('[1] = B, [2] = D', 'CODE')).toEqual({ mode: 'blanks', answer: { 1: 'B', 2: 'D' } });
  });

  it('ne prend pas pour des options les lignes à l\'intérieur d\'un bloc de code', () => {
    const q = parseQuestionBlock([
      '### Q06-099', '- **Type** : QCU', '- **Niveau** : 1', '- **Domaine** : D2', '- **Cours** : 06 §6.1', '',
      '**Énoncé**', 'Texte de la question assez long pour le test.', '```python', '- A. pas une option', '```', '',
      '- A. un', '- B. deux', '', '**Réponse** : B', '', '**Justifications**', '- **A ❌** non.', '- **B ✅** oui.', '',
      '**À retenir** : deux.',
    ].join('\n'));
    expect(q.options.map((o) => o.key)).toEqual(['A', 'B']);
    expect(q.stem).toContain('- A. pas une option');
    expect(q.justifications.map((j) => j.ok)).toEqual([false, true]);
    expect(q.takeaway).toBe('deux.');
  });
});

describe('scoring', () => {
  it('corrige un QCM sans tenir compte de l\'ordre des cases cochées', () => {
    const q = { mode: 'multi', answer: ['A', 'C'] };
    expect(isCorrect(q, ['C', 'A'])).toBe(true);
    expect(isCorrect(q, ['A', 'B'])).toBe(false);
  });

  it('corrige un ordre en tenant compte de la séquence', () => {
    const q = { mode: 'order', answer: ['B', 'A'] };
    expect(isCorrect(q, ['B', 'A'])).toBe(true);
    expect(isCorrect(q, ['A', 'B'])).toBe(false);
  });

  it('calcule la maîtrise d\'après la dernière tentative', () => {
    const byId = { Q1: { chapter: '01' }, Q2: { chapter: '01' }, Q3: { chapter: '02' } };
    const m = masteryByChapter({ Q1: [{ ok: false }, { ok: true }], Q2: [{ ok: false }], Q3: [{ ok: true }] }, byId, ['01', '02', '03']);
    expect(m['01']).toMatchObject({ ok: 1, seen: 2, pct: 0.5 });
    expect(m['03'].pct).toBeNull();
  });

  it('compte 0 pour un domaine jamais travaillé dans la préparation', () => {
    const chapters = [{ id: '01', domain: 'D1' }, { id: '05', domain: 'D2' }, { id: '11', domain: 'D3' }];
    expect(readiness({ '01': { pct: 0.9 }, '05': { pct: 0.6 }, '11': { pct: null } }, chapters)).toBe(500);
  });
});

describe('roadmap', () => {
  const chapters = Array.from({ length: 12 }, (_, i) => ({ id: String(i + 1).padStart(2, '0'), title: `C${i + 1}` }));
  const scores = Object.fromEntries(chapters.map((c, i) => [c.id, i / 12]));

  it('couvre chaque jour jusqu\'à la veille de l\'examen, avec examens blancs et veille légère', () => {
    const { days } = generateRoadmap({ startDate: '2026-12-13', examDate: '2026-12-25', chapters, scores });
    expect(days.length).toBe(12);
    expect(days[0].date).toBe('2026-12-13');
    expect(days.at(-1).date).toBe('2026-12-24');
    expect(days.at(-1).kind).toBe('final');
    expect(days.filter((d) => d.kind === 'exam').length).toBe(2);
  });

  it('planifie chaque chapitre exactement une fois, les plus faibles en premier', () => {
    const { days, ranking } = generateRoadmap({ startDate: '2026-12-13', examDate: '2026-12-25', chapters, scores });
    expect(ranking[0].id).toBe('01');
    const planned = new Set(days.flatMap((d) => d.tasks.filter((t) => t.ch).map((t) => t.ch)));
    expect(planned.size).toBe(12);
    expect(days[0].tasks[0].ch).toBe('01');
  });

  it('reste valide quand il reste très peu de jours', () => {
    const { days } = generateRoadmap({ startDate: '2026-12-23', examDate: '2026-12-25', chapters, scores });
    expect(days.length).toBe(2);
    const planned = new Set(days.flatMap((d) => d.tasks.filter((t) => t.ch).map((t) => t.ch)));
    expect(planned.size).toBe(12);
    expect(generateRoadmap({ startDate: '2026-12-25', examDate: '2026-12-25', chapters, scores }).days).toEqual([]);
  });

  it('classe les niveaux', () => {
    expect(categorize(0.3)).toBe('weak');
    expect(categorize(0.6)).toBe('medium');
    expect(categorize(0.9)).toBe('strong');
  });

  it('calcule les écarts de dates en local', () => {
    expect(daysBetween('2026-12-13', '2026-12-25')).toBe(12);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});
