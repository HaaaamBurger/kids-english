"use client";

import { useSyncExternalStore } from "react";
import type { GameId } from "./catalog/games";
import type { Skill, SkillStars } from "./skills";
import type { Absence } from "./attendance";
import type { Level } from "./catalog/levels";
import type { LessonGrammarPractice } from "./grammar-bank";
import type { Weekday } from "./schedule";
import type { LessonSong } from "./song";
import type { WorldId } from "./catalog/worlds";
import { wordImageKey, type WordImage } from "./word-image";
import type { TeacherNote } from "./teacher-notes";
import type { TeacherTask } from "./teacher-tasks";
import { LESSON_LEGENDARY_CHANCE, pickLegendary } from "./legendaries";
import type { LessonListening, TeacherListening } from "./listening";
import type { LessonVideo } from "./video-quiz";
import type { TeacherVideo } from "./videos";
import type {
  LessonWorksheet,
  Worksheet,
  WorksheetResult,
} from "./worksheets";

/*
  The app's state as the screens see it: loaded from the backend after sign-in, and every change
  is saved back there (db-sync.ts).
*/

export type Group = {
  id: string;
  name: string;
  studentCount: number;
  worldId: WorldId;
  bookId: string;
  /** Only for bookId "custom": the title the teacher gave her own book. The file itself is not stored yet. */
  customBookTitle?: string;
  /** Days the group meets online. Optional: older groups were created without a schedule. */
  scheduleDays?: Weekday[];
  /** "HH:MM", local time. */
  scheduleTime?: string;
  /** Zoom / Meet / Teams link where the live lesson happens. */
  meetingUrl?: string;
  /** Group picture. Older groups have none and show the default blocky character. */
  avatar?: GroupAvatarChoice;
  /** The dictionary's folders as the children see them: a copy, since children can't read her dictionary. */
  topics?: GroupTopic[];
  currentLevel: Level;
  targetLevel: Level;
  inviteCode: string;
  createdAt: string;
};

export type VocabItem = {
  id: string;
  term: string;
  translation: string;
  emoji?: string;
  example?: string;
  exampleTranslation?: string;
};

export type GrammarTable = { columns: string[]; rows: string[][] };

export type GrammarUse = { label: string; example: string };

export type GrammarBlock = {
  title: string;
  rule: string;
  examples: string[];
  /** When we use it, each with an example: habits and routine, facts, schedules… */
  uses?: GrammarUse[];
  /** Signal words that hint at this grammar: always, usually, now, yesterday… */
  signalWords?: string[];
  /** Which ready-made template it started from; the teacher can edit everything after. */
  templateId?: string;
  table?: GrammarTable;
};

export type Material = { id: string; title: string; url: string };

/** What the teacher fills in once per unit of a book; lessons and homework are built from it. */
export type UnitContent = {
  unitId: string;
  topic: string;
  vocabulary: VocabItem[];
  /** First grammar topic; kept for units saved before several topics were possible. */
  grammar: GrammarBlock;
  /** All grammar topics of the unit (a unit can have two or more). */
  grammars?: GrammarBlock[];
  materials: Material[];
  /** Ready-made chunks children learn whole: "How are you?", "Can I have…?". Older units have none. */
  phrases?: BilingualLine[];
  /** Can-do goals: "I can talk about my room." Shown to children and parents. */
  goals?: BilingualLine[];
  /** The unit's lessons from the book's contents: 1.1, 1.2, 1.3… Older units have none. */
  sections?: UnitSection[];
  updatedAt: string;
};

/** One lesson inside a unit, e.g. "3.2 What are you doing?": its grammar and the words it brings. */
export type UnitSection = {
  id: string;
  code: string;
  title: string;
  /** Grammar named for this lesson in the contents, e.g. "Present Continuous". */
  grammar?: string;
  /** Terms of the unit's vocabulary that belong to this lesson. */
  words: string[];
};

/** A book the teacher added herself: a title and its units; the units are filled like any other. */
export type OwnBook = {
  id: string;
  title: string;
  units: { id: string; title: string }[];
  createdAt: string;
};

/** An English line with its Ukrainian translation (phrases, unit goals). */
export type BilingualLine = { id: string; english: string; ukrainian: string };

export type GroupAvatarChoice =
  { kind: "preset"; id: string } | { kind: "upload"; dataUrl: string };

export type LessonKind = "lesson" | "homework";

export type LessonOrigin = "teacher" | "ai";

export type GameDifficulty = "easier" | "group" | "harder";

export type GameSettings = {
  rounds: number;
  difficulty: GameDifficulty;
  /** Only for timed games (e.g. "Підлога — лава"). */
  secondsPerAnswer?: number;
  /** Plays only the words of this topic of the lesson; none means all the lesson's words. */
  wordGroupId?: string;
};

/** A topic of the lesson's words, e.g. "Transport". Terms point at the lesson's word lines by their English part. */
export type WordGroup = { id: string; title: string; terms: string[] };

/** One word of the group's dictionary. */
/** What kind of word it is: the teacher picks it; the card shows the short form (n, v, adj…). */
export const PARTS_OF_SPEECH = {
  noun: { short: "n", name: "іменник" },
  verb: { short: "v", name: "дієслово" },
  adjective: { short: "adj", name: "прикметник" },
  adverb: { short: "adv", name: "прислівник" },
  pronoun: { short: "pron", name: "займенник" },
  preposition: { short: "prep", name: "прийменник" },
  phrase: { short: "phr", name: "фраза" },
} as const;
export type PartOfSpeech = keyof typeof PARTS_OF_SPEECH;

export const isPartOfSpeech = (value: unknown): value is PartOfSpeech =>
  typeof value === "string" && Object.hasOwn(PARTS_OF_SPEECH, value);

export type DictionaryWord = {
  term: string;
  translation: string;
  /** Older words and words from lessons have none until the teacher (or the AI) sets it. */
  partOfSpeech?: PartOfSpeech;
};

/** Where a dictionary folder came from: a unit of the book, a topic of a lesson, or the teacher herself. */
export type DictionaryFolderSource = "unit" | "lesson" | "own";

/** A folder of the group's dictionary: "Unit 1", "Професії", "Транспорт"… A word lives in one folder. */
export type DictionaryFolder = {
  id: string;
  title: string;
  source: DictionaryFolderSource;
  /** Unit id or "lessonId:topicId": lets «Підтягнути нові слова» find the folder again. */
  sourceKey?: string;
  /** The book's unit the words come from ("Get started", "Unit 1"…), shown in grey. None for her own mix. */
  unitId?: string;
  /** The teacher gave the whole folder to the children: it shows in every child's dictionary. */
  forKids?: boolean;
  words: DictionaryWord[];
};

/** A dictionary folder as the children see it: only the title and the words. */
export type GroupTopic = {
  id: string;
  title: string;
  /** Shown to every child; other folders show only once the child has met one of their words. */
  forKids?: boolean;
  words: { term: string; translation: string }[];
};

/** The group's dictionary: folders of words that live apart from the lessons. Only the teacher sees it. */
export type GroupDictionary = {
  folders: DictionaryFolder[];
  /** Words the teacher deleted (termKey): «Підтягнути нові слова» doesn't bring them back. */
  removedTerms: string[];
  /** The deleted words themselves, with their folder, so «Повернути» can put them back. Newest first. */
  removedWords?: RemovedDictionaryWord[];
  updatedAt: string;
};

/** A deleted dictionary word and the folder it was in (that folder may be gone too). */
export type RemovedDictionaryWord = DictionaryWord & {
  folderId: string;
  folderTitle: string;
  unitId?: string;
  removedAt: string;
};

export type Lesson = {
  id: string;
  groupId: string;
  kind: LessonKind;
  unitId: string | null;
  topic: string;
  words: string[];
  gameIds: GameId[];
  gameSettings?: Partial<Record<GameId, GameSettings>>;
  /** Homework deadline, "YYYY-MM-DD". */
  dueDate: string | null;
  /** Day of a class lesson, "YYYY-MM-DD". Older lessons have none. */
  date?: string | null;
  /** Short task for the children, shown before the games. */
  note?: string;
  /** Homework on paper: children photograph it and send it, the teacher reviews it. */
  writtenTask?: string;
  /** Grammar topic taken from the unit, e.g. "There is / There are". */
  grammarTopic?: string;
  /** Links used in the lesson: Miro boards, videos, documents. */
  materials?: Material[];
  /** Extra activities beyond the games, e.g. "Song: Head, shoulders…". */
  activities?: string[];
  /** Stages of a class lesson around the games. Older lessons and homework have none. */
  scenario?: LessonScenario;
  /** Who drafted it: "ai" after «Скласти з ШІ». Older lessons have none and count as the teacher's own. */
  origin?: LessonOrigin;
  /** Sentences for the grammar games written for this lesson (AI draft, checked by the teacher). */
  grammarPractice?: LessonGrammarPractice;
  /** The lesson's words sorted into topics. Older lessons have none and play all their words. */
  wordGroups?: WordGroup[];
  /** «Дивись і відповідай»: the YouTube video and its tasks. */
  video?: LessonVideo;
  /** «Аудіювання з картинками»: the recording and its sentences with gaps. */
  listening?: LessonListening;
  /** A picture shown instead of the plain title on the lesson's start screen ("/covers/winter.webp"). */
  cover?: string;
  /** Worksheets children fill in, copied from the library with their pictures. */
  worksheets?: LessonWorksheet[];
  /** How the class slides look, changed right on the slides: the cover title and the card's print. */
  slides?: {
    /** The look of the whole deck; lessons without one get the plain brand look. */
    theme?: PresentationTheme;
    title?: string;
    pattern?: SlidePattern;
    card?: SlideCardTone;
  };
  createdAt: string;
};

export type PresentationTheme = "yapigo" | "christmas" | "winter" | "summer";

export const DEFAULT_PRESENTATION_THEME: PresentationTheme = "yapigo";

/** Themes of the class slides. "yapigo" is the brand look with no holiday; winter and summer come later. */
export const PRESENTATION_THEMES: { id: PresentationTheme; title: string; emoji: string; ready: boolean }[] = [
  { id: "yapigo", title: "Без теми", emoji: "💜", ready: true },
  { id: "christmas", title: "Різдвяна", emoji: "🎄", ready: true },
  { id: "winter", title: "Зимова", emoji: "❄️", ready: false },
  { id: "summer", title: "Літня", emoji: "☀️", ready: false },
];

export type SlideCardTone = "blush" | "cream" | "mint" | "gold";

export type SlidePattern =
  | "sparkles"
  | "snowflakes"
  | "trees"
  | "stripes"
  | "candy"
  | "plaid"
  | "dots"
  | "plain";

/**
  A class lesson runs warm-up → explanation → games → speaking → exit task.
  Every stage but the games is optional; a missing key means the stage is off.
*/
export type LessonScenario = {
  warmup?: {
    /** Go through the word cards together. */
    flashcards: boolean;
    /** Cards of this word topic only; none means all the lesson's words. */
    wordGroupId?: string;
    /** A song or video to open from the screen. */
    link?: Material;
  };
  explain?: {
    /** Show the lesson's grammar cards from the unit. */
    grammar: boolean;
    /** Book pages to open from the teacher's own PDF, e.g. "24, 26-27". The file never leaves her computer. */
    bookPages?: string;
  };
  /** «Пісня»: the class listens and takes the lyrics apart, word by word. */
  song?: LessonSong;
  /** More songs for the same «Пісня» slide, picked by tabs: e.g. a video to listen to and its key words. */
  moreSongs?: LessonSong[];
  /** Questions to the class, and a short role-play: a situation and the lines two children act out. */
  speaking?: { questions: string[]; dialogue?: SpeakingDialogue };
  /** A last short task before goodbye, e.g. "Name three things in your kitchen". */
  exitTask?: string;
  /** «Ваше ДЗ»: the teacher's short notes on each child's written homework, shown at the end of the lesson. */
  homeworkReview?: HomeworkReview[];
};

/** One child's written homework: what went well and each mistake with its fix. */
export type HomeworkReview = {
  student: string;
  praise?: string;
  mistakes: HomeworkMistake[];
};

/** «got presents» → «get presents»: the note says why, in a few words. */
export type HomeworkMistake = { wrong: string; right: string; note?: string };

export type DialogueLine = { speaker: string; text: string };
/** A part in the role-play: the children make up their own lines from its task and the phrases. */
export type DialogueRole = { title: string; task: string };
export type SpeakingDialogue = {
  situation: string;
  /** A sample conversation: hidden on the slide until the teacher shows it. */
  lines: DialogueLine[];
  roles?: DialogueRole[];
  /** Phrases to build their own lines from, e.g. "Can I have …, please?". */
  phrases?: string[];
};

export type TeacherState = {
  groups: Group[];
  lessons: Lesson[];
  /** Keyed by unit id, e.g. "go-getter-3-u3". */
  units: Record<string, UnitContent>;
  /** Grammar types the teacher saved to reuse in other units. */
  grammarTemplates: CustomGrammarTemplate[];
  students: Student[];
  completions: LessonCompletion[];
  practices: WordPractice[];
  books: OwnBook[];
  photoSubmissions: PhotoSubmission[];
  /** Catalog books the teacher removed from "Мої книги"; they can be brought back. */
  hiddenBookIds: string[];
  legendaries: LegendaryAward[];
  feedback: LessonFeedback[];
  /** Photos on the word cards, by English word (see word-image.ts). Older data has none. */
  wordImages: Record<string, WordImage>;
  /** Cover pictures of the teacher's own topics («Мої теми»): photo key by topic title (lower case). Older data has none. */
  topicCovers?: Record<string, string>;
  /** Each group's dictionary, by group id. Saved once the teacher changes it; older data has none. */
  dictionaries: Record<string, GroupDictionary>;
  /** The teacher's worksheet library. Older data has none. */
  worksheets: Worksheet[];
  /** The teacher's video library (links and own files). Older data has none. */
  videos: TeacherVideo[];
  /** Listenings the teacher saved to use again. Older data has none. */
  listenings?: TeacherListening[];
  /** When the teacher last opened her notifications (ISO). Older data has none. */
  notificationsSeenAt?: string;
  /** Notices the teacher deleted from her bell (ids from teacherNotices). Older data has none. */
  dismissedNoticeIds?: string[];
  /** Chat between a child's parents and the teacher, saved on the backend (only the teacher's account sees it). */
  messages?: ChatMessage[];
  /** Her own calendar notes (meetings, reminders). Older data has none. */
  teacherNotes?: TeacherNote[];
  /** Her own to-dos on the home page. Older data has none. */
  teacherTasks?: TeacherTask[];
  /** The name she typed to be greeted by. Older data has none. */
  teacherName?: string;
  /** Each child's outfit, opened chests, upgrades and swaps, as saved (gear-store.ts reads it), by student id. */
  gearStates?: Record<string, unknown>;
};

export type ChatAuthor = "parent" | "teacher";

/** One message in the parents–teacher chat about one child. */
export type ChatMessage = {
  id: string;
  studentId: string;
  groupId: string;
  from: ChatAuthor;
  text: string;
  sentAt: string;
  /** When the other side opened the chat after this message. */
  readAt?: string;
};

export type LegendaryReason = "fast-homework" | "great-lesson";

/** A legendary treasure one child got, and why. */
export type LegendaryAward = {
  id: string;
  studentId: string;
  groupId: string;
  legendaryId: string;
  reason: LegendaryReason;
  lessonId: string;
  awardedAt: string;
};

export type LessonMood = "super" | "good" | "hard";

/** The teacher's note after a class lesson. A "super" lesson may drop a legendary for the whole group. */
/** Photos of a child's written homework and the teacher's reply. One per child per homework. */
export type PhotoSubmission = {
  id: string;
  lessonId: string;
  groupId: string;
  studentId: string;
  /** Ids of the photos in the backend's file storage (photo-store.ts). */
  photoIds: string[];
  submittedAt: string;
  teacherNote?: string;
  reviewedAt?: string;
};

/** A personal note to one child; the stars are for the skills that were in the lesson. */
export type StudentNote = {
  studentId: string;
  text: string;
  scores?: SkillStars;
  /** Set when the child missed the lesson; a missed lesson has no stars. */
  absence?: Absence;
};

export type LessonFeedback = {
  id: string;
  lessonId: string;
  groupId: string;
  mood: LessonMood;
  text: string;
  /** A personal note for each child: what went well, what to practise. */
  studentNotes?: StudentNote[];
  /** Skills that were in the lesson; the teacher grades only these. */
  skills?: Skill[];
  legendaryDropped: boolean;
  createdAt: string;
};

/** A child in a group: a nickname and a picture, nothing else. */
export type Student = {
  id: string;
  groupId: string;
  name: string;
  avatar: GroupAvatarChoice;
  joinedAt: string;
  /** The secret part of the child's personal link (/s/…); only with the database. */
  linkToken?: string;
};

export type GameResult = {
  gameId: GameId;
  correct: number;
  total: number;
  mistakes: string[];
};

/** A child finished a lesson or homework: results per game and the sticker they earned. */
export type LessonCompletion = {
  id: string;
  studentId: string;
  groupId: string;
  lessonId: string;
  results: GameResult[];
  stickerId: string;
  /** How long the games took, from "Почати" to the last answer. Older results have none. */
  durationMs?: number;
  /** What the child wrote in the lesson's worksheets. */
  worksheets?: WorksheetResult[];
  finishedAt: string;
};

/** A child practised their tricky words on their own: no treasure, but the words can move up. */
export type WordPractice = {
  id: string;
  studentId: string;
  groupId: string;
  words: string[];
  mistakes: string[];
  durationMs?: number;
  /** "live": answered from the child's device during a lesson (the teacher's screen saved it). */
  source?: "live";
  lessonId?: string;
  /** Practice of one topic folder: its words may be in no lesson, so their translations come along. */
  topicId?: string;
  translations?: Record<string, string>;
  finishedAt: string;
};

export type CustomGrammarTemplate = GrammarBlock & { id: string };

const STORAGE_KEY = "kids-english.teacher.v1";
const EMPTY_STATE: TeacherState = {
  groups: [],
  lessons: [],
  units: {},
  grammarTemplates: [],
  students: [],
  completions: [],
  practices: [],
  books: [],
  photoSubmissions: [],
  hiddenBookIds: [],
  legendaries: [],
  feedback: [],
  wordImages: {},
  dictionaries: {},
  worksheets: [],
  videos: [],
};

const listeners = new Set<() => void>();

/** Only the one-time import reads it: data a teacher kept in this browser before the backend. */
const readRaw = () => {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

/*
  The state comes from the backend once the teacher (or a child's device) is signed in, and every
  change is pushed back there. Before that it is empty and nothing is saved.
*/
let remoteState: TeacherState | null = null;
let pushRemote: ((prev: TeacherState, next: TeacherState) => void) | null =
  null;

export const enterRemoteMode = (
  state: TeacherState,
  push: (prev: TeacherState, next: TeacherState) => void,
) => {
  remoteState = state;
  pushRemote = push;
  listeners.forEach((listener) => listener());
};

export const leaveRemoteMode = () => {
  remoteState = null;
  pushRemote = null;
  listeners.forEach((listener) => listener());
};

export const isRemoteMode = () => remoteState !== null;

/** Children's new answers fetched from the database; shown at once, nothing is saved back. */
export const applyChildResults = (
  results: Pick<
    TeacherState,
    "completions" | "practices" | "legendaries" | "photoSubmissions" | "gearStates"
  >,
) => {
  if (!remoteState) return;
  remoteState = { ...remoteState, ...results };
  listeners.forEach((listener) => listener());
};

/** Puts a new personal link into the screen state after it was saved in the database. */
export const setStudentLinkToken = (studentId: string, linkToken: string) => {
  if (!remoteState) return;
  remoteState = {
    ...remoteState,
    students: remoteState.students.map((student) =>
      student.id === studentId ? { ...student, linkToken } : student,
    ),
  };
  listeners.forEach((listener) => listener());
};

/** What this browser kept before the database: offered for moving into it. */
export const readLocalState = (): TeacherState => {
  const raw = readRaw();
  if (!raw) return EMPTY_STATE;
  try {
    return normalize(JSON.parse(raw) as Partial<TeacherState>);
  } catch {
    return EMPTY_STATE;
  }
};

export const emptyTeacherState = (): TeacherState => ({ ...EMPTY_STATE });

const normalize = (parsed: Partial<TeacherState>): TeacherState => ({
  groups: parsed.groups ?? [],
  lessons: parsed.lessons ?? [],
  units: parsed.units ?? {},
  grammarTemplates: parsed.grammarTemplates ?? [],
  students: parsed.students ?? [],
  completions: parsed.completions ?? [],
  practices: parsed.practices ?? [],
  books: parsed.books ?? [],
  photoSubmissions: parsed.photoSubmissions ?? [],
  hiddenBookIds: parsed.hiddenBookIds ?? [],
  legendaries: parsed.legendaries ?? [],
  feedback: parsed.feedback ?? [],
  wordImages: parsed.wordImages ?? {},
  topicCovers: parsed.topicCovers ?? {},
  worksheets: parsed.worksheets ?? [],
  videos: parsed.videos ?? [],
  listenings: parsed.listenings ?? [],
  notificationsSeenAt: parsed.notificationsSeenAt,
  dismissedNoticeIds: parsed.dismissedNoticeIds ?? [],
  messages: parsed.messages ?? [],
  dictionaries: Object.fromEntries(
    Object.entries(parsed.dictionaries ?? {}).map(([groupId, dictionary]) => [
      groupId,
      { ...dictionary, removedWords: dictionary.removedWords ?? [] },
    ]),
  ),
});

const getSnapshot = (): TeacherState => remoteState ?? EMPTY_STATE;

const getServerSnapshot = () => EMPTY_STATE;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Signed out there is nowhere to save, so a change is dropped. */
const writeState = (next: TeacherState) => {
  if (!remoteState) return;
  const prev = remoteState;
  remoteState = next;
  listeners.forEach((listener) => listener());
  pushRemote?.(prev, next);
};

/** The current state outside React, for helpers that change one part of it. */
export const readTeacherState = getSnapshot;

export const setTeacherNotes = (teacherNotes: TeacherNote[]) =>
  writeState({ ...getSnapshot(), teacherNotes });

export const setTeacherTasks = (teacherTasks: TeacherTask[]) =>
  writeState({ ...getSnapshot(), teacherTasks });

export const setTeacherName = (teacherName: string) =>
  writeState({ ...getSnapshot(), teacherName });

export const setGearState = (studentId: string, gearState: unknown) => {
  const current = getSnapshot();
  writeState({ ...current, gearStates: { ...current.gearStates, [studentId]: gearState } });
};

export const useTeacherState = () =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

/** True once the browser snapshot is in use, so empty states don't flash before data loads. */
export const useIsClient = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/** Adds ready-made records (e.g. a demo child) to the lists that already exist. */
export const appendRecords = (
  extra: Pick<
    TeacherState,
    "groups" | "lessons" | "students" | "completions" | "practices" | "feedback"
  > &
    Pick<TeacherState, "messages">,
) => {
  const current = getSnapshot();
  writeState({
    ...current,
    groups: [...current.groups, ...extra.groups],
    lessons: [...current.lessons, ...extra.lessons],
    students: [...current.students, ...extra.students],
    completions: [...current.completions, ...extra.completions],
    practices: [...current.practices, ...extra.practices],
    feedback: [...current.feedback, ...extra.feedback],
    messages: [...(current.messages ?? []), ...(extra.messages ?? [])],
  });
};

const createId = () => crypto.randomUUID();

const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const createInviteCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (byte) => INVITE_ALPHABET[byte % INVITE_ALPHABET.length],
  ).join("");

export type NewGroup = Omit<Group, "id" | "inviteCode" | "createdAt">;

export const addGroup = (input: NewGroup): Group => {
  const group: Group = {
    ...input,
    id: createId(),
    inviteCode: createInviteCode(),
    createdAt: new Date().toISOString(),
  };
  const state = getSnapshot();
  writeState({ ...state, groups: [...state.groups, group] });
  return group;
};

export const updateGroup = (id: string, changes: Partial<NewGroup>) => {
  const state = getSnapshot();
  writeState({
    ...state,
    groups: state.groups.map((group) =>
      group.id === id ? { ...group, ...changes } : group,
    ),
  });
};

/** Removes the group and every lesson and homework that belongs to it. */
export const removeGroup = (id: string) => {
  const state = getSnapshot();
  writeState({
    ...state,
    groups: state.groups.filter((group) => group.id !== id),
    lessons: state.lessons.filter((lesson) => lesson.groupId !== id),
  });
};

/**
 * Deletes a lesson or homework. Children keep the treasures they already earned for it,
 * so their worlds and levels don't shrink; the teacher's note on it goes away.
 */
export const removeLesson = (id: string) => {
  const state = getSnapshot();
  writeState({
    ...state,
    lessons: state.lessons.filter((lesson) => lesson.id !== id),
    feedback: state.feedback.filter((item) => item.lessonId !== id),
  });
};

export type NewLesson = Omit<Lesson, "id" | "createdAt">;

/** Edits a lesson or homework; results children already have stay as they are. */
export const updateLesson = (id: string, changes: NewLesson) => {
  const state = getSnapshot();
  writeState({
    ...state,
    lessons: state.lessons.map((lesson) =>
      lesson.id === id ? { ...lesson, ...changes } : lesson,
    ),
  });
};

export const addLesson = (input: NewLesson): Lesson => {
  const lesson: Lesson = {
    ...input,
    id: createId(),
    createdAt: new Date().toISOString(),
  };
  const state = getSnapshot();
  writeState({ ...state, lessons: [...state.lessons, lesson] });
  return lesson;
};

/** Puts a photo on the word's card everywhere it is used, or takes it off (null). */
export const setWordImage = (term: string, image: WordImage | null) => {
  const key = wordImageKey(term);
  if (!key) return;
  const state = getSnapshot();
  const rest = Object.fromEntries(
    Object.entries(state.wordImages).filter(([word]) => word !== key),
  );
  writeState({
    ...state,
    wordImages: image ? { ...rest, [key]: image } : rest,
  });
};

/** «  Winter » and «winter» are the same own topic. */
export const topicCoverKey = (title: string) => title.trim().replace(/\s+/g, " ").toLowerCase();

/** Puts a cover picture on the teacher's own topic, or takes it off (null). */
export const setTopicCover = (title: string, photoId: string | null) => {
  const key = topicCoverKey(title);
  if (!key) return;
  const state = getSnapshot();
  const rest = Object.fromEntries(
    Object.entries(state.topicCovers ?? {}).filter(([topic]) => topic !== key),
  );
  writeState({ ...state, topicCovers: photoId ? { ...rest, [key]: photoId } : rest });
};

/** The dictionary's folders as the children get them: titles and words only. */
const topicsOf = (folders: DictionaryFolder[]): GroupTopic[] | undefined => {
  const topics = folders
    .filter((folder) => folder.words.length > 0)
    .map((folder) => ({
      id: folder.id,
      title: folder.title,
      ...(folder.forKids && { forKids: true }),
      words: folder.words.map(({ term, translation }) => ({
        term,
        translation,
      })),
    }));
  return topics.length > 0 ? topics : undefined;
};

// Children read only their group's row, so the folders travel with the group.
const withTopics = (
  groups: Group[],
  groupId: string,
  folders: DictionaryFolder[],
) =>
  groups.map((group) =>
    group.id === groupId ? { ...group, topics: topicsOf(folders) } : group,
  );

/** Saves the group's whole dictionary (its folders, in order). */
export const saveDictionary = (
  groupId: string,
  dictionary: Omit<GroupDictionary, "updatedAt">,
) => {
  const state = getSnapshot();
  writeState({
    ...state,
    dictionaries: {
      ...state.dictionaries,
      [groupId]: { ...dictionary, updatedAt: new Date().toISOString() },
    },
    groups: withTopics(state.groups, groupId, dictionary.folders),
  });
};

/** Gives the children the folders the teacher sees now (also a dictionary that was never saved). */
export const syncGroupTopics = (
  groupId: string,
  folders: DictionaryFolder[],
) => {
  const state = getSnapshot();
  const group = state.groups.find((item) => item.id === groupId);
  if (
    !group ||
    JSON.stringify(group.topics) === JSON.stringify(topicsOf(folders))
  )
    return;
  writeState({ ...state, groups: withTopics(state.groups, groupId, folders) });
};

/** Shows or hides a catalog book in "Мої книги"; its filled units stay. */
/** Adds the worksheet or replaces the one with the same id. */
export const saveWorksheet = (
  sheet: Omit<Worksheet, "createdAt" | "updatedAt"> & { createdAt?: string },
) => {
  const state = getSnapshot();
  const now = new Date().toISOString();
  const saved: Worksheet = {
    ...sheet,
    createdAt: sheet.createdAt ?? now,
    updatedAt: now,
  };
  const exists = state.worksheets.some((item) => item.id === sheet.id);
  writeState({
    ...state,
    worksheets: exists
      ? state.worksheets.map((item) => (item.id === sheet.id ? saved : item))
      : [saved, ...state.worksheets],
  });
  return saved;
};

/** Lessons keep their own copies, so removing it from the library doesn't touch them. */
/** Adds the listening to the teacher's collection, the newest first. */
export const saveListening = (listening: LessonListening): TeacherListening => {
  const state = getSnapshot();
  const saved = { ...listening, id: newId(), createdAt: new Date().toISOString() };
  writeState({ ...state, listenings: [saved, ...(state.listenings ?? [])] });
  return saved;
};

/** Lessons keep their own copies, so removing it from the collection doesn't touch them. */
export const removeListening = (id: string) => {
  const state = getSnapshot();
  writeState({ ...state, listenings: (state.listenings ?? []).filter((item) => item.id !== id) });
};

/** Adds the video or replaces the one with the same id. */
export const saveVideo = (video: TeacherVideo) => {
  const state = getSnapshot();
  const exists = state.videos.some((item) => item.id === video.id);
  writeState({
    ...state,
    videos: exists
      ? state.videos.map((item) => (item.id === video.id ? video : item))
      : [video, ...state.videos],
  });
  return video;
};

export const removeWorksheet = (id: string) => {
  const state = getSnapshot();
  writeState({
    ...state,
    worksheets: state.worksheets.filter((item) => item.id !== id),
  });
};

export const setBookHidden = (bookId: string, hidden: boolean) => {
  const state = getSnapshot();
  const rest = state.hiddenBookIds.filter((id) => id !== bookId);
  writeState({ ...state, hiddenBookIds: hidden ? [...rest, bookId] : rest });
};

/** Deletes the teacher's own book with everything filled in its units. */
export const removeBook = (bookId: string) => {
  const state = getSnapshot();
  const unitIds = new Set(
    state.books
      .find((book) => book.id === bookId)
      ?.units.map((unit) => unit.id) ?? [],
  );
  writeState({
    ...state,
    books: state.books.filter((book) => book.id !== bookId),
    units: Object.fromEntries(
      Object.entries(state.units).filter(([unitId]) => !unitIds.has(unitId)),
    ),
  });
};

export const saveBook = (book: OwnBook) => {
  const state = getSnapshot();
  const exists = state.books.some((item) => item.id === book.id);
  writeState({
    ...state,
    books: exists
      ? state.books.map((item) => (item.id === book.id ? book : item))
      : [...state.books, book],
  });
};

/** Fills several units at once, e.g. after reading a book's contents and word list. */
export const saveUnits = (contents: Omit<UnitContent, "updatedAt">[]) => {
  const state = getSnapshot();
  const updatedAt = new Date().toISOString();
  writeState({
    ...state,
    units: {
      ...state.units,
      ...Object.fromEntries(
        contents.map((content) => [content.unitId, { ...content, updatedAt }]),
      ),
    },
  });
};

export const saveUnit = (content: Omit<UnitContent, "updatedAt">) => {
  const state = getSnapshot();
  writeState({
    ...state,
    units: {
      ...state.units,
      [content.unitId]: { ...content, updatedAt: new Date().toISOString() },
    },
  });
};

export const newId = () => crypto.randomUUID();

export const saveGrammarTemplate = (template: GrammarBlock) => {
  const state = getSnapshot();
  const saved: CustomGrammarTemplate = {
    ...template,
    templateId: undefined,
    id: createId(),
  };
  writeState({
    ...state,
    grammarTemplates: [...state.grammarTemplates, saved],
  });
  return saved;
};

export const removeGrammarTemplate = (id: string) => {
  const state = getSnapshot();
  writeState({
    ...state,
    grammarTemplates: state.grammarTemplates.filter(
      (template) => template.id !== id,
    ),
  });
};

/** Grammar topics of a unit, also for units saved before "grammars" existed. */
export const unitGrammars = (content?: UnitContent): GrammarBlock[] => {
  if (!content) return [];
  if (content.grammars?.length) return content.grammars;
  return content.grammar.title ? [content.grammar] : [];
};

export const addStudent = (
  input: Omit<Student, "id" | "joinedAt">,
): Student => {
  const student: Student = {
    ...input,
    id: createId(),
    joinedAt: new Date().toISOString(),
  };
  const state = getSnapshot();
  writeState({ ...state, students: [...state.students, student] });
  return student;
};

/** Children can change their own name or avatar from the profile. */
/** Removes a child and everything saved about them: results, practice, legendaries. */
export const removeStudent = (id: string) => {
  const state = getSnapshot();
  writeState({
    ...state,
    students: state.students.filter((student) => student.id !== id),
    completions: state.completions.filter((item) => item.studentId !== id),
    practices: state.practices.filter((item) => item.studentId !== id),
    legendaries: state.legendaries.filter((item) => item.studentId !== id),
  });
};

export const updateStudent = (
  id: string,
  patch: Partial<Pick<Student, "name" | "avatar">>,
) => {
  const state = getSnapshot();
  writeState({
    ...state,
    students: state.students.map((student) =>
      student.id === id ? { ...student, ...patch } : student,
    ),
  });
};

/**
 * Saves a finished task. An earlier try without a treasure (stickerId "") is replaced,
 * so the teacher sees the child's latest attempt and the island opens once they pass.
 */
export const addCompletion = (
  input: Omit<LessonCompletion, "id" | "finishedAt">,
): LessonCompletion => {
  const completion: LessonCompletion = {
    ...input,
    id: createId(),
    finishedAt: new Date().toISOString(),
  };
  const state = getSnapshot();
  const earlierTries = (item: LessonCompletion) =>
    item.studentId === input.studentId &&
    item.lessonId === input.lessonId &&
    item.stickerId === "";
  writeState({
    ...state,
    completions: [
      ...state.completions.filter((item) => !earlierTries(item)),
      completion,
    ],
  });
  return completion;
};

export const addPractice = (
  input: Omit<WordPractice, "id" | "finishedAt">,
): WordPractice => {
  const practice: WordPractice = {
    ...input,
    id: createId(),
    finishedAt: new Date().toISOString(),
  };
  const state = getSnapshot();
  writeState({ ...state, practices: [...state.practices, practice] });
  return practice;
};

const ownedLegendaries = (state: TeacherState, studentId: string) =>
  state.legendaries
    .filter((award) => award.studentId === studentId)
    .map((award) => award.legendaryId);

/** Gives one child a random legendary they don't have yet; null when the season is over or they have them all. */
export const awardLegendary = (
  input: Omit<LegendaryAward, "id" | "awardedAt" | "legendaryId">,
): LegendaryAward | null => {
  const state = getSnapshot();
  const item = pickLegendary(ownedLegendaries(state, input.studentId));
  if (!item) return null;
  const award: LegendaryAward = {
    ...input,
    legendaryId: item.id,
    id: createId(),
    awardedAt: new Date().toISOString(),
  };
  writeState({ ...state, legendaries: [...state.legendaries, award] });
  return award;
};

/**
 * Saves the teacher's note on a class lesson. When it was "super", a legendary may drop,
 * and then every child in the group gets one at once, so nobody is left out.
 */
export const addLessonFeedback = (
  input: Pick<
    LessonFeedback,
    | "lessonId"
    | "groupId"
    | "mood"
    | "text"
    | "studentNotes"
    | "skills"
  >,
) => {
  const state = getSnapshot();
  const groupStudents = state.students.filter(
    (student) => student.groupId === input.groupId,
  );
  const dropped =
    input.mood === "super" &&
    groupStudents.length > 0 &&
    Math.random() < LESSON_LEGENDARY_CHANCE;
  const now = new Date().toISOString();
  const awards: LegendaryAward[] = dropped
    ? groupStudents.flatMap((student) => {
        const item = pickLegendary(ownedLegendaries(state, student.id));
        return item
          ? [
              {
                id: createId(),
                studentId: student.id,
                groupId: input.groupId,
                legendaryId: item.id,
                reason: "great-lesson" as const,
                lessonId: input.lessonId,
                awardedAt: now,
              },
            ]
          : [];
      })
    : [];
  const feedback: LessonFeedback = {
    ...input,
    id: createId(),
    legendaryDropped: awards.length > 0,
    createdAt: now,
  };
  writeState({
    ...state,
    feedback: [
      ...state.feedback.filter((item) => item.lessonId !== input.lessonId),
      feedback,
    ],
    legendaries: [...state.legendaries, ...awards],
  });
  return { feedback, awards };
};

/**
 * Changes the note and the children's notes after saving. The legendary chance was already
 * used when the feedback was first saved, so it isn't rolled again.
 */
export const updateLessonFeedback = (
  lessonId: string,
  changes: Pick<
    LessonFeedback,
    "mood" | "text" | "studentNotes" | "skills"
  >,
) => {
  const state = getSnapshot();
  writeState({
    ...state,
    feedback: state.feedback.map((item) =>
      item.lessonId === lessonId ? { ...item, ...changes } : item,
    ),
  });
};

/** Sends (or re-sends) photos of written homework; a new send waits for review again. */
export const submitPhotos = (
  input: Pick<
    PhotoSubmission,
    "lessonId" | "groupId" | "studentId" | "photoIds"
  >,
) => {
  const state = getSnapshot();
  const before = state.photoSubmissions.find(
    (item) =>
      item.lessonId === input.lessonId && item.studentId === input.studentId,
  );
  const submission: PhotoSubmission = {
    ...input,
    id: before?.id ?? createId(),
    submittedAt: new Date().toISOString(),
    teacherNote: before?.teacherNote,
  };
  writeState({
    ...state,
    photoSubmissions: [
      ...state.photoSubmissions.filter((item) => item.id !== submission.id),
      submission,
    ],
  });
  return submission;
};

export const sendChatMessage = (
  input: Omit<ChatMessage, "id" | "sentAt" | "readAt">,
): ChatMessage => {
  const message: ChatMessage = {
    ...input,
    id: createId(),
    sentAt: new Date().toISOString(),
  };
  const state = getSnapshot();
  writeState({ ...state, messages: [...(state.messages ?? []), message] });
  return message;
};

/** `reader` opened the chat about this child: the other side's messages count as read. */
export const markChatRead = (studentId: string, reader: ChatAuthor) => {
  const state = getSnapshot();
  const unread = (state.messages ?? []).some(
    (item) =>
      item.studentId === studentId && item.from !== reader && !item.readAt,
  );
  if (!unread) return;
  const now = new Date().toISOString();
  writeState({
    ...state,
    messages: (state.messages ?? []).map((item) =>
      item.studentId === studentId && item.from !== reader && !item.readAt
        ? { ...item, readAt: now }
        : item,
    ),
  });
};

/** The teacher opened her notifications: everything up to now counts as seen. */
export const markTeacherNoticesSeen = () => {
  const state = getSnapshot();
  writeState({ ...state, notificationsSeenAt: new Date().toISOString() });
};

/** The teacher deleted one notice from her bell. */
export const dismissNotice = (id: string) => {
  const state = getSnapshot();
  const dismissed = state.dismissedNoticeIds ?? [];
  if (dismissed.includes(id)) return;
  writeState({ ...state, dismissedNoticeIds: [...dismissed, id] });
};

/** «Очистити все»: hides every notice there is now; ids of events gone since are dropped. */
export const dismissNotices = (ids: string[]) => {
  const state = getSnapshot();
  writeState({
    ...state,
    notificationsSeenAt: new Date().toISOString(),
    dismissedNoticeIds: [...new Set(ids)],
  });
};

/** The teacher's reply to a photo homework; the child sees it in their world. */
export const reviewPhotos = (id: string, teacherNote: string) => {
  const state = getSnapshot();
  writeState({
    ...state,
    photoSubmissions: state.photoSubmissions.map((item) =>
      item.id === id
        ? { ...item, teacherNote, reviewedAt: new Date().toISOString() }
        : item,
    ),
  });
};

/** How many different children finished this lesson. */
export const finishedCount = (
  completions: LessonCompletion[],
  lessonId: string,
) =>
  new Set(
    completions
      .filter((completion) => completion.lessonId === lessonId)
      .map((completion) => completion.studentId),
  ).size;

const mergeById = <T extends { id: string }>(current: T[], incoming: T[]) => {
  const known = new Set(current.map((item) => item.id));
  return [...current, ...incoming.filter((item) => !known.has(item.id))];
};

/** What the browser has that the database doesn't yet, counted for the "move it" banner. */
export const localOnlyCount = (incoming: TeacherState) => {
  const current = getSnapshot();
  const missing = <T extends { id: string }>(local: T[], remote: T[]) => {
    const known = new Set(remote.map((item) => item.id));
    return local.filter((item) => !known.has(item.id)).length;
  };
  const feedbackKnown = new Set(current.feedback.map((item) => item.lessonId));
  return {
    groups: missing(incoming.groups, current.groups),
    lessons: missing(incoming.lessons, current.lessons),
    other:
      missing(incoming.students, current.students) +
      missing(incoming.completions, current.completions) +
      missing(incoming.practices, current.practices) +
      missing(incoming.legendaries, current.legendaries) +
      missing(incoming.books, current.books) +
      missing(incoming.photoSubmissions, current.photoSubmissions) +
      missing(incoming.worksheets, current.worksheets) +
      missing(incoming.videos, current.videos) +
      incoming.feedback.filter((item) => !feedbackKnown.has(item.lessonId))
        .length +
      Object.keys(incoming.units).filter((unitId) => !current.units[unitId])
        .length,
  };
};

/**
 * Adds this browser's data to the current (database) data. Nothing already there is changed;
 * the save goes through the usual path, so it lands in the database.
 */
export const importState = (incoming: TeacherState) => {
  const current = getSnapshot();
  const knownFeedback = new Set(current.feedback.map((item) => item.lessonId));
  writeState({
    groups: mergeById(current.groups, incoming.groups),
    students: mergeById(current.students, incoming.students),
    lessons: mergeById(current.lessons, incoming.lessons),
    books: mergeById(current.books, incoming.books),
    worksheets: mergeById(current.worksheets, incoming.worksheets),
    videos: mergeById(current.videos, incoming.videos),
    notificationsSeenAt:
      current.notificationsSeenAt ?? incoming.notificationsSeenAt,
    dismissedNoticeIds: [
      ...new Set([
        ...(current.dismissedNoticeIds ?? []),
        ...(incoming.dismissedNoticeIds ?? []),
      ]),
    ],
    units: { ...incoming.units, ...current.units },
    wordImages: { ...incoming.wordImages, ...current.wordImages },
    topicCovers: { ...incoming.topicCovers, ...current.topicCovers },
    dictionaries: { ...incoming.dictionaries, ...current.dictionaries },
    grammarTemplates: mergeById(
      current.grammarTemplates,
      incoming.grammarTemplates,
    ),
    hiddenBookIds: [
      ...new Set([...current.hiddenBookIds, ...incoming.hiddenBookIds]),
    ],
    feedback: [
      ...current.feedback,
      ...incoming.feedback.filter((item) => !knownFeedback.has(item.lessonId)),
    ],
    completions: mergeById(current.completions, incoming.completions),
    practices: mergeById(current.practices, incoming.practices),
    legendaries: mergeById(current.legendaries, incoming.legendaries),
    photoSubmissions: mergeById(
      current.photoSubmissions,
      incoming.photoSubmissions,
    ),
  });
};
