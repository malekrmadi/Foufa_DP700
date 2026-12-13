// Charge tout le contenu Markdown au moment du build (Vite import.meta.glob).
import { parseChapter, parseQuestionFile, parseCaseFile } from './parser.js';

const chapterFiles = import.meta.glob('../../../content/chapitres/*.md', { query: '?raw', import: 'default', eager: true });
const questionFiles = import.meta.glob('../../../content/questions/*.md', { query: '?raw', import: 'default', eager: true });
const caseFiles = import.meta.glob('../../../content/etudes-de-cas/*.md', { query: '?raw', import: 'default', eager: true });
const planFiles = import.meta.glob('../../../content/00-programme-et-plan-de-revision.md', { query: '?raw', import: 'default', eager: true });

const baseName = (path) => path.split('/').pop();

export const chapters = Object.entries(chapterFiles)
  .map(([path, md]) => parseChapter(md, baseName(path)))
  .sort((a, b) => a.id.localeCompare(b.id));

export const chapterById = Object.fromEntries(chapters.map((c) => [c.id, c]));

export const cases = Object.entries(caseFiles)
  .map(([path, md]) => parseCaseFile(md, baseName(path)))
  .sort((a, b) => a.id.localeCompare(b.id));

export const caseById = Object.fromEntries(cases.map((c) => [c.id, c]));

const regularQuestions = Object.values(questionFiles).flatMap((md) => parseQuestionFile(md));
const caseQuestions = cases.flatMap((c) => c.questions);

export const questions = [...regularQuestions, ...caseQuestions];
export const regular = regularQuestions.sort((a, b) => a.id.localeCompare(b.id));
export const questionById = Object.fromEntries(questions.map((q) => [q.id, q]));

export const programme = Object.values(planFiles)[0] || '';

export const DOMAINS = {
  D1: 'Implémenter et gérer une solution analytique',
  D2: 'Ingérer et transformer les données',
  D3: 'Surveiller et optimiser',
};

export const allFlashcards = chapters.flatMap((c) => c.flashcards);
