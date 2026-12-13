import { describe, it, expect } from 'vitest';
import { chapters, questions, regular, cases, chapterById, allFlashcards, DOMAINS } from './content.js';
import { isCorrect } from './scoring.js';

describe('Contenu : chapitres', () => {
  it('charge les 12 chapitres avec titre, domaine, fiche et flashcards', () => {
    expect(chapters.map((c) => c.id)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']);
    for (const c of chapters) {
      expect(c.title, c.id).toBeTruthy();
      expect(['D1', 'D2', 'D3'], c.id).toContain(c.domain);
      expect(c.fiche, c.id).toMatch(/FICHE SYNTHÈSE/);
      expect(c.flashcards.length, c.id).toBeGreaterThanOrEqual(10);
      expect(c.sections.length, c.id).toBeGreaterThanOrEqual(3);
    }
    expect(allFlashcards.every((f) => f.front && f.back)).toBe(true);
  });
});

describe('Contenu : banque de questions', () => {
  it('contient le lot 1 et le lot 2, sans identifiant en double', () => {
    expect(regular.length).toBeGreaterThanOrEqual(140);
    const ids = questions.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(questions.map((q) => [q.id, q]))('%s est complète et cohérente', (id, q) => {
    expect(q.stem.length, 'énoncé').toBeGreaterThan(20);
    expect(chapterById[q.chapter], 'chapitre').toBeTruthy();
    expect(['D1', 'D2', 'D3'], 'domaine').toContain(q.domain);
    expect(q.justifications.length, 'justifications').toBeGreaterThan(0);
    expect(q.refs.length, 'référence au cours').toBeGreaterThan(0);

    // chaque section citée existe dans le chapitre correspondant
    for (const r of q.refs) {
      const secs = chapterById[r.ch]?.sections.map((s) => s.sec) || [];
      expect(secs, `section ${r.ch} §${r.sec}`).toContain(r.sec);
    }

    const keys = q.options.map((o) => o.key);
    switch (q.mode) {
      case 'single':
      case 'multi':
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        q.answer.forEach((a) => expect(keys).toContain(a));
        break;
      case 'order':
        expect([...q.answer].sort()).toEqual([...keys].sort());
        break;
      case 'yesno':
        expect(q.statements.length).toBe(q.answer.length);
        q.answer.forEach((a) => expect(['Oui', 'Non']).toContain(a));
        break;
      case 'blanks':
        expect(q.blanks.length).toBe(Object.keys(q.answer).length);
        for (const bl of q.blanks) expect(bl.options.map((o) => o.key)).toContain(q.answer[bl.n]);
        break;
      default:
        throw new Error(`mode inconnu ${q.mode}`);
    }

    // la bonne réponse est bien reconnue comme correcte
    const good = q.mode === 'single' ? q.answer[0] : q.answer;
    expect(isCorrect(q, good)).toBe(true);
  });
});

describe('Contenu : encodage', () => {
  it('ne contient aucun accent abîmé (UTF-8 lu comme Latin-1)', () => {
    const all = JSON.stringify({ DOMAINS, chapters, questions, cases });
    expect(all).not.toMatch(/Ã[©¨ª«´®¯§ ¹»¼]|Â[ «»]/);
  });
});

describe('Contenu : études de cas', () => {
  it('charge 3 études de cas avec contexte et questions', () => {
    expect(cases.length).toBeGreaterThanOrEqual(3);
    for (const c of cases) {
      expect(c.context).toMatch(/Requirements|Overview/);
      expect(c.questions.length).toBeGreaterThanOrEqual(5);
      expect(c.questions.every((q) => q.isCase && q.caseId === c.id)).toBe(true);
    }
  });
});
