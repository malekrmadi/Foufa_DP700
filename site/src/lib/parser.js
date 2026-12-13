// Transforme le contenu Markdown (../content) en données structurées.
// Le format des questions est décrit dans content/00-format-des-questions.md.

const META_RE = /^- \*\*(.+?)\*\* : (.*)$/;
const OPTION_RE = /^- ([A-H])\. (.*)$/;
const BLANK_RE = /^- \[(\d+)\] : (.*)$/;
const STATEMENT_RE = /^(\d+)\. (.*)$/;

const pad2 = (n) => String(n).padStart(2, '0');

/** Extrait les références de cours : "02 §2.3, 03 §3.2, §3.4" → [{ch:'02', sec:'2.3'}, …] */
export function parseRefs(text) {
  const refs = [];
  const re = /§(\d+)\.(\d+)/g;
  let m;
  while ((m = re.exec(text || ''))) {
    refs.push({ ch: pad2(m[1]), sec: `${Number(m[1])}.${Number(m[2])}` });
  }
  return refs;
}

/** Options d'un trou de code : "A. `x` — B. `y`" → [{key:'A', text:'`x`'}, …] */
function parseBlankOptions(text) {
  return text
    .split(/\s+—\s+/)
    .map((part) => part.trim().match(/^([A-H])\. (.*)$/))
    .filter(Boolean)
    .map((m) => ({ key: m[1], text: m[2].trim() }));
}

/** Analyse la ligne « Réponse » et en déduit le mode de réponse. */
export function parseAnswer(raw, type) {
  const text = raw.trim();
  if (text.includes('→')) {
    return { mode: 'order', answer: text.split('→').map((s) => s.trim()) };
  }
  if (/\[\d+\]/.test(text)) {
    const answer = {};
    for (const m of text.matchAll(/\[(\d+)\]\s*=\s*([A-H])/g)) answer[m[1]] = m[2];
    return { mode: 'blanks', answer };
  }
  if (type === 'OUI-NON') {
    return { mode: 'yesno', answer: text.split(',').map((s) => s.trim()) };
  }
  const letters = text.split(',').map((s) => s.trim()).filter(Boolean);
  return letters.length > 1 ? { mode: 'multi', answer: letters } : { mode: 'single', answer: letters };
}

/** Analyse un bloc de question (commence par "### ID"). */
export function parseQuestionBlock(block, extra = {}) {
  const lines = block.replace(/\r/g, '').split('\n');
  const id = lines[0].replace(/^###\s+/, '').trim();
  const meta = {};
  const stem = [];
  const options = [];
  const blanks = [];
  const statements = [];
  const justifications = [];
  let answerRaw = '';
  let takeaway = '';
  let section = 'meta';
  let inFence = false;

  for (const line of lines.slice(1)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) inFence = !inFence;

    if (!inFence) {
      if (trimmed === '**Énoncé**') { section = 'stem'; continue; }
      if (trimmed.startsWith('**Réponse**')) { answerRaw = trimmed.replace(/^\*\*Réponse\*\*\s*:\s*/, ''); section = 'after'; continue; }
      if (trimmed === '**Justifications**') { section = 'just'; continue; }
      if (trimmed.startsWith('**À retenir**')) { takeaway = trimmed.replace(/^\*\*À retenir\*\*\s*:\s*/, ''); section = 'end'; continue; }
    }

    if (section === 'meta') {
      const m = trimmed.match(META_RE);
      if (m) meta[m[1]] = m[2].trim();
      continue;
    }
    if (section === 'stem') {
      if (!inFence && !trimmed.startsWith('```')) {
        const opt = trimmed.match(OPTION_RE);
        if (opt) { options.push({ key: opt[1], text: opt[2].trim() }); continue; }
        const blank = trimmed.match(BLANK_RE);
        if (blank) { blanks.push({ n: blank[1], options: parseBlankOptions(blank[2]) }); continue; }
        if (/^Options pour \[\d+\]/.test(trimmed)) continue;
        const st = trimmed.match(STATEMENT_RE);
        if (st && meta.Type === 'OUI-NON') { statements.push({ n: st[1], text: st[2].trim() }); continue; }
      }
      stem.push(line);
      continue;
    }
    if (section === 'just') {
      if (trimmed.startsWith('- ')) {
        const text = trimmed.slice(2).trim();
        const ok = text.includes('✅') ? true : text.includes('❌') ? false : null;
        justifications.push({ text, ok });
      } else if (trimmed && justifications.length) {
        justifications[justifications.length - 1].text += ' ' + trimmed;
      }
    }
  }

  const rawType = (meta.Type || '').trim();
  const caseMatch = rawType.match(/^CAS\s*\((.+)\)$/);
  const type = caseMatch ? caseMatch[1].trim() : rawType;
  const { mode, answer } = parseAnswer(answerRaw, type);
  const refs = parseRefs(meta.Cours);
  const idChapter = id.match(/^Q(\d{2})-/);
  const chapter = idChapter ? idChapter[1] : refs[0]?.ch || null;
  const domain = meta.Domaine || extra.domain || null;

  return {
    id,
    type,
    isCase: Boolean(caseMatch) || Boolean(extra.caseId),
    caseId: extra.caseId || null,
    level: Number(meta.Niveau) || 2,
    domain,
    competence: meta['Compétence'] || '',
    refs,
    chapter,
    stem: trimBlankLines(stem.join('\n')),
    options,
    blanks,
    statements,
    mode,
    answer,
    justifications,
    takeaway,
  };
}

function trimBlankLines(text) {
  return text.replace(/^\s*\n+/, '').replace(/\n+\s*$/, '');
}

/** Découpe un fichier en blocs "### ..." et analyse chaque question. */
export function parseQuestionFile(md, extra = {}) {
  const text = md.replace(/\r/g, '');
  const blocks = text.split(/\n(?=### )/).filter((b) => /^### (Q\d{2}-\d{3}|CAS\d{2}-Q\d+)/.test(b));
  return blocks.map((b) => parseQuestionBlock(b.replace(/\n---\s*$/m, ''), extra));
}

const CASE_DOMAIN_BY_CHAPTER = (ch) => (Number(ch) <= 4 ? 'D1' : Number(ch) <= 10 ? 'D2' : 'D3');

/** Étude de cas : contexte + questions. */
export function parseCaseFile(md, fileName) {
  const text = md.replace(/\r/g, '');
  const num = (fileName.match(/cas-(\d+)/) || [])[1] || '00';
  const caseId = `CAS${num}`;
  const title = (text.match(/^# (.+)$/m) || [])[1] || caseId;
  const [before] = text.split(/\n## Questions\s*\n/);
  const context = before.replace(/^# .+\n/, '').replace(/^>.*\n/gm, '').replace(/^---\s*$/gm, '').trim();
  const questions = parseQuestionFile(text, { caseId }).map((q) => ({
    ...q,
    isCase: true,
    domain: q.domain || CASE_DOMAIN_BY_CHAPTER(q.chapter),
  }));
  return { id: caseId, title: title.replace(/^Étude de cas \d+ — /, ''), fullTitle: title, context, questions };
}

/** Chapitre : titre, corps du cours, fiche, flashcards, sections. */
export function parseChapter(md, fileName) {
  const text = md.replace(/\r/g, '');
  const id = (fileName.match(/(\d{2})-/) || [])[1];
  const titleLine = (text.match(/^# (.+)$/m) || [])[1] || '';
  const title = titleLine.replace(/^Chapitre \d+ — /, '');
  const domain = (text.match(/\*\*Domaine\*\* : (D\d)/) || [])[1] || null;
  const duration = (text.match(/\*\*Durée estimée\*\* : (.+)/) || [])[1] || '';

  const ficheIdx = text.indexOf('## 📄 FICHE SYNTHÈSE');
  const flashIdx = text.indexOf('## 🃏 Flashcards');
  const course = text.slice(0, ficheIdx > -1 ? ficheIdx : undefined).replace(/^# .+\n/, '').trim();
  const fiche = ficheIdx > -1 ? text.slice(ficheIdx, flashIdx > -1 ? flashIdx : undefined).trim() : '';
  const flashText = flashIdx > -1 ? text.slice(flashIdx) : '';

  const flashcards = [];
  for (const line of flashText.split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    // | # | Recto | Verso |  → ['', '#', 'Recto', 'Verso', '']
    if (cells.length >= 5 && /^\d+$/.test(cells[1])) {
      flashcards.push({ id: `${id}-F${pad2(cells[1])}`, chapter: id, front: cells[2], back: cells.slice(3, -1).join(' | ') });
    }
  }

  const sections = [];
  for (const m of text.matchAll(/^## (\d+)\.(\d+) (.+)$/gm)) {
    sections.push({ sec: `${Number(m[1])}.${Number(m[2])}`, title: m[3].trim() });
  }

  return { id, title, domain, duration, course, fiche, flashcards, sections };
}

export function sectionAnchor(sec) {
  return `s-${String(sec).replace('.', '-')}`;
}
