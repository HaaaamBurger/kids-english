import { findGrammarTemplate } from "./catalog/grammar-templates";
import { matchGrammarTopic } from "./grammar-bank";
import type {
  GrammarBlock,
  UnitContent,
  UnitSection,
  VocabItem,
} from "./teacher-store";

/*
  Reads what a teacher pastes from her book: the contents page and the word list at the back.
  No AI: it looks for "Unit 3", lesson numbers like "3.2", and "word — переклад" lines.
  The teacher checks the preview before anything is saved.
*/

export type ParsedSection = { code: string; title: string; grammar?: string };
export type ParsedWord = {
  term: string;
  translation: string;
  section?: string;
};
export type ParsedUnit = {
  number: number;
  topic: string;
  sections: ParsedSection[];
  words: ParsedWord[];
};

const UNIT_LINE = /^(?:unit|розділ|юніт)\s*(\d{1,2})\b[\s:.\-–—|]*(.*)$/i;
const STARTER_LINE =
  /^(get\s*started|starter(?:\s*unit)?|welcome(?:\s*unit)?|introduction)\b[\s:.\-–—|]*(.*)$/i;
const SECTION_LINE = /^(\d{1,2})\.(\d{1,2})\b[\s:.\-–—|]*(.*)$/;
const COLUMNS = /\t+|\s*\|\s*|\s{2,}/;
const PAGE_NUMBER = /\s+(?:p\.?\s*)?\d{1,3}$/i;
const PHONETICS = /\/[^/]+\/|\[[^\]]+\]/g;
const PART_OF_SPEECH =
  /\s+\(?(?:n|v|adj|adv|prep|phr|phr v|pron|conj|exp|pl|n pl)\.?\)?$/i;
const CYRILLIC = /[А-Яа-яЇїІіЄєҐґ]/;
const LATIN = /[A-Za-z]/;

const clean = (line: string) =>
  line.replace(/\s+/g, " ").replace(PAGE_NUMBER, "").trim();
const rawLines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.replace(/ /g, " ").trim())
    .filter(Boolean);

const unitStart = (line: string): { number: number; rest: string } | null => {
  const unit = line.match(UNIT_LINE);
  if (unit) return { number: Number(unit[1]), rest: unit[2] ?? "" };
  const starter = line.match(STARTER_LINE);
  if (starter) return { number: 0, rest: starter[2] || starter[1] || "" };
  return null;
};

/** Grammar named in a contents line: a topic the system knows, or a "Grammar: …" column. */
const grammarIn = (columns: string[]) => {
  const known = columns
    .map((column) => matchGrammarTopic(column))
    .find(Boolean);
  if (known) return known.title;
  const labelled = columns.find((column) => /^grammar\b/i.test(column));
  return labelled?.replace(/^grammar\s*[:\-–—]?\s*/i, "").trim() || undefined;
};

type Units = Map<number, ParsedUnit>;

const unitFor = (units: Units, number: number) => {
  const existing = units.get(number);
  if (existing) return existing;
  const created: ParsedUnit = { number, topic: "", sections: [], words: [] };
  units.set(number, created);
  return created;
};

const readContents = (text: string, units: Units) => {
  let current: ParsedUnit | null = null;
  let lastSection: ParsedSection | null = null;
  rawLines(text).forEach((raw) => {
    const start = unitStart(raw);
    if (start) {
      current = unitFor(units, start.number);
      const topic = clean(start.rest.split(COLUMNS)[0] ?? "");
      if (topic && !current.topic) current.topic = topic;
      lastSection = null;
      return;
    }
    const section = raw.match(SECTION_LINE);
    if (section) {
      current = unitFor(units, Number(section[1]));
      const columns = (section[3] ?? "")
        .split(COLUMNS)
        .map(clean)
        .filter(Boolean);
      const code = `${section[1]}.${section[2]}`;
      if (current.sections.some((item) => item.code === code)) return;
      lastSection = {
        code,
        title: columns[0] ?? "",
        grammar: grammarIn(columns.slice(1)) ?? grammarIn(columns),
      };
      current.sections.push(lastSection);
      return;
    }
    // A grammar line under a lesson ("Grammar: Present Continuous") belongs to that lesson.
    const grammar = grammarIn(raw.split(COLUMNS).map(clean));
    if (lastSection && grammar && !lastSection.grammar)
      lastSection.grammar = grammar;
  });
};

/** "armchair /ˈɑːmtʃeə/ n — крісло" → { term: "armchair", translation: "крісло" }. */
export const parseWordLine = (
  line: string,
): Omit<ParsedWord, "section"> | null => {
  const text = line.replace(PHONETICS, " ").replace(/\s+/g, " ").trim();
  if (!LATIN.test(text) || /^\d+$/.test(text)) return null;
  const split = text.split(/\s+[—–-]\s+|\t+|\s{2,}|\s*=\s*/);
  let term = split[0] ?? "";
  let translation = split.slice(1).join(" ").trim();
  if (!translation) {
    const firstCyrillic = text.search(CYRILLIC);
    if (firstCyrillic > 0) {
      term = text.slice(0, firstCyrillic);
      translation = text.slice(firstCyrillic);
    }
  }
  term = term
    .trim()
    .replace(PART_OF_SPEECH, "")
    .replace(/[,;:]+$/, "")
    .trim();
  translation = translation.replace(/^[—–\-:]\s*/, "").trim();
  if (!term || !LATIN.test(term) || CYRILLIC.test(term) || term.length > 60)
    return null;
  return { term, translation };
};

const IGNORED = /^(word\s*list|wordlist|vocabulary|словник|page\s*\d+)$/i;

const readWordList = (text: string, units: Units) => {
  let current: ParsedUnit | null = null;
  let section: string | undefined;
  rawLines(text).forEach((raw) => {
    // Unit and lesson numbers are read before page numbers are cut, so "Unit 2" stays whole.
    const start = unitStart(raw);
    if (start) {
      current = unitFor(units, start.number);
      section = undefined;
      return;
    }
    const sectionLine = raw.match(SECTION_LINE);
    if (sectionLine && !CYRILLIC.test(sectionLine[3] ?? "")) {
      current = unitFor(units, Number(sectionLine[1]));
      section = `${sectionLine[1]}.${sectionLine[2]}`;
      const rest = parseWordLine(sectionLine[3] ?? "");
      if (rest && /\s[—–-]\s|[А-Яа-я]/.test(sectionLine[3] ?? ""))
        current.words.push({ ...rest, section });
      return;
    }
    const line = clean(raw);
    if (!current || !line || IGNORED.test(line)) return;
    const word = parseWordLine(line);
    if (!word) return;
    if (
      current.words.some(
        (item) => item.term.toLowerCase() === word.term.toLowerCase(),
      )
    )
      return;
    current.words.push({ ...word, section });
  });
};

export const parseBookText = (
  contents: string,
  wordList: string,
): ParsedUnit[] => {
  const units: Units = new Map();
  readContents(contents, units);
  readWordList(wordList, units);
  return [...units.values()].toSorted((a, b) => a.number - b.number);
};

export const unitIdFor = (bookId: string, number: number) =>
  `${bookId}-u${number}`;
export const unitTitleFor = (number: number) =>
  number === 0 ? "Get started" : `Unit ${number}`;

const createId = () => crypto.randomUUID();

/** "1.10" comes after "1.9": compares the unit and lesson numbers, not the text. */
const byCode = (a: UnitSection, b: UnitSection) => {
  const [unitA = 0, lessonA = 0] = a.code.split(".").map(Number);
  const [unitB = 0, lessonB = 0] = b.code.split(".").map(Number);
  return unitA - unitB || lessonA - lessonB;
};

/**
 * Reading a book in parts adds lessons instead of replacing them: a lesson read again keeps its id
 * and words, gains new words, and takes a title or grammar only where it had none.
 */
const mergeSections = (
  before: UnitSection[],
  found: UnitSection[],
): UnitSection[] => {
  const merged = new Map(before.map((section) => [section.code, section]));
  found.forEach((section) => {
    const old = merged.get(section.code);
    merged.set(
      section.code,
      old
        ? {
            ...old,
            title: old.title || section.title,
            grammar: old.grammar ?? section.grammar,
            words: [...new Set([...old.words, ...section.words])],
          }
        : section,
    );
  });
  return [...merged.values()].toSorted(byCode);
};

const grammarBlockFor = (name: string): GrammarBlock => {
  const template = findGrammarTemplate(matchGrammarTopic(name)?.id);
  if (!template) return { title: name, rule: "", examples: [] };
  return {
    title: template.title,
    rule: template.rule,
    examples: template.examples,
    uses: template.uses,
    signalWords: template.signalWords,
    table: template.table,
    templateId: template.id,
  };
};

/**
 * Turns the preview into unit contents, keeping what the teacher already typed:
 * new words are added, existing ones stay; grammar topics are added once.
 */
export const toUnitContents = (
  bookId: string,
  parsed: ParsedUnit[],
  existing: Record<string, UnitContent>,
): Omit<UnitContent, "updatedAt">[] =>
  parsed.map((unit) => {
    const unitId = unitIdFor(bookId, unit.number);
    const before = existing[unitId];
    const known = new Set(
      (before?.vocabulary ?? []).map((item) => item.term.toLowerCase()),
    );
    const added: VocabItem[] = unit.words
      .filter((word) => !known.has(word.term.toLowerCase()))
      .map((word) => ({
        id: createId(),
        term: word.term,
        translation: word.translation,
      }));
    const grammarsBefore =
      before?.grammars ?? (before?.grammar?.title ? [before.grammar] : []);
    const grammarNames = [
      ...new Set(
        unit.sections.flatMap((section) =>
          section.grammar ? [section.grammar] : [],
        ),
      ),
    ];
    const newGrammars = grammarNames
      .map(grammarBlockFor)
      .filter(
        (block) =>
          !grammarsBefore.some(
            (item) => item.title.toLowerCase() === block.title.toLowerCase(),
          ),
      );
    const grammars = [...grammarsBefore, ...newGrammars];
    const sections = mergeSections(
      before?.sections ?? [],
      unit.sections.map((section) => ({
        id: createId(),
        code: section.code,
        title: section.title,
        grammar: section.grammar
          ? grammarBlockFor(section.grammar).title
          : undefined,
        words: unit.words
          .filter((word) => word.section === section.code)
          .map((word) => word.term),
      })),
    );
    return {
      unitId,
      topic: before?.topic || unit.topic,
      vocabulary: [...(before?.vocabulary ?? []), ...added],
      grammars,
      grammar: grammars[0] ?? { title: "", rule: "", examples: [] },
      materials: before?.materials ?? [],
      phrases: before?.phrases,
      goals: before?.goals,
      sections: sections.length > 0 ? sections : undefined,
    };
  });
