"use client";

import {
  BookOpen,
  CalendarDays,
  Gamepad2,
  Paperclip,
  Camera,
  Check,
  PenLine,
  ListChecks,
  MessageSquareText,
  Plus,
  X,
  Presentation,
  type LucideIcon,
} from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckMark } from "@/components/ui/check-mark";
import { DatePicker as CalendarField } from "@/components/ui/date-picker";
import { Field, Select, TextArea, TextInput } from "@/components/ui/field";
import { bookTitle, findBook } from "@/lib/catalog/books";
import { findReadyLesson } from "@/lib/catalog/ready-lessons";
import {
  findGrammarTopic,
  grammarTopicsIn,
  hasPracticeItems,
} from "@/lib/grammar-bank";
import type { LessonDraft } from "@/lib/backend/assistant-types";
import {
  practiceFromDraft,
  practiceFromText,
  joinPractice,
  practiceToText,
  type PracticeText,
} from "@/lib/lesson-practice";
import {
  GAMES,
  needsLessonWords,
  PLAYABLE_GAME_IDS,
  type Game,
  type GameId,
} from "@/lib/catalog/games";
import { cn } from "@/lib/cn";
import { formatShortDay, nextLessonDates, todayIso } from "@/lib/schedule";
import {
  addLesson,
  updateLesson,
  useIsClient,
  useTeacherState,
  type GameSettings,
  type Group,
  type Lesson,
  type LessonKind,
  type LessonOrigin,
  type Material,
  DEFAULT_PRESENTATION_THEME,
  PRESENTATION_THEMES,
  type PresentationTheme,
  type UnitContent,
  type UnitSection,
  type WordGroup,
  unitGrammars,
} from "@/lib/teacher-store";
import { MaterialIcon } from "@/components/material-link";
import { MaterialsEditor } from "@/components/materials-editor";
import Link from "next/link";
import {
  fromScenarioDraft,
  SCENARIO_EXIT_MAX_LENGTH,
  SCENARIO_MAX_QUESTIONS,
  ScenarioEditor,
  toScenarioDraft,
  type ScenarioDraft,
} from "./scenario-editor";
import { AiDraftPanel } from "./ai-draft-panel";
import {
  DEFAULT_GAME_SETTINGS,
  defaultSettingsFor,
  GamesPicker,
} from "./games-picker";
import { LessonTicket } from "./lesson-ticket";
import { ListeningEditor } from "./listening-editor";
import { interleaveGames } from "@/lib/lesson-plan";
import {
  cleanListening,
  emptyListening,
  hasSound,
  isPlayableListening,
  MIN_LISTENING_ITEMS,
  type LessonListening,
} from "@/lib/listening";
import { LessonOriginBadge } from "@/components/lesson-origin-badge";
import { GrammarBlock } from "./grammar-block";
import { GrammarPracticeEditor } from "./grammar-practice-editor";
import { DictionaryWordsPicker } from "./dictionary-words-picker";
import { VideoQuizEditor } from "./video-quiz-editor";
import { WorksheetsPicker } from "./worksheets-picker";
import {
  BackStepButton,
  NextStepButton,
  StepNav,
  type LessonStep,
} from "./lesson-steps";
import {
  cleanTask,
  isCompleteTask,
  youtubeIdOf,
  type LessonVideo,
} from "@/lib/video-quiz";
import { WORKSHEET_QUERY, type LessonWorksheet } from "@/lib/worksheets";
import {
  readDictionaryPick,
  wordLine,
  type DictionaryPick,
} from "@/lib/group-dictionary";
import type { LessonWord } from "@/lib/word-progress";
import {
  addToWordGroup,
  cleanWordGroups,
  groupsFromSections,
  termKey,
} from "@/lib/word-groups";

const OWN_TOPIC = "own-topic";
const MIN_WORDS = 4;
const NOTE_MAX_LENGTH = 200;
const LESSON_DATE_CHOICES = 3;
const DEFAULT_HOMEWORK_DAYS = 3;

const DUE_PRESETS = [
  { days: 1, label: "Завтра" },
  { days: 3, label: "За 3 дні" },
  { days: 7, label: "За тиждень" },
];

type FormErrors = {
  lessonDate?: string;
  topic?: string;
  words?: string;
  games?: string;
  video?: string;
  listening?: string;
  dueDate?: string;
};

/** Which step of the form holds the field with this error. */
const ERROR_STEPS: Record<keyof FormErrors, number> = {
  lessonDate: 1,
  dueDate: 1,
  topic: 2,
  words: 2,
  games: 3,
  video: 3,
  listening: 3,
};

const ERROR_FOCUS_TARGETS: Record<keyof FormErrors, string> = {
  lessonDate: "lesson-date",
  topic: "own-topic",
  words: "words",
  games: "games-first",
  video: "video-quiz-url",
  listening: "listening-collection",
  dueDate: "due-date",
};

/** Local "YYYY-MM-DD" (toISOString would shift the day in UTC). */
const toDateInputValue = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const dateInDays = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
};

const parseWords = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

const pluralWords = (count: number) => {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return "слів";
  if (last === 1) return "слово";
  if (last >= 2 && last <= 4) return "слова";
  return "слів";
};

const pluralGames = (count: number) => {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return "ігор";
  if (last === 1) return "гра";
  if (last >= 2 && last <= 4) return "гри";
  return "ігор";
};

export const NewLessonForm = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const searchParams = useSearchParams();
  const { groups, lessons, units: unitContents } = useTeacherState();
  const isClient = useIsClient();
  const group = groups.find((item) => item.id === groupId);

  if (!isClient) return null;
  if (!group) {
    return (
      <PageHeader
        title="Групу не знайдено"
        back={{ href: "/teacher", label: "Головна" }}
      />
    );
  }

  // "?from=<id>" copies another lesson of this group, e.g. to give the same games as homework.
  // "?edit=<id>" opens an existing lesson or homework for changes.
  const editing = lessons.find(
    (lesson) =>
      lesson.id === searchParams.get("edit") && lesson.groupId === group.id,
  );
  // "?ready=<id>" starts from a ready lesson of the catalog, e.g. «Winter».
  const source =
    editing ??
    lessons.find(
      (lesson) =>
        lesson.id === searchParams.get("from") && lesson.groupId === group.id,
    ) ??
    findReadyLesson(searchParams.get("ready"))?.build(group.id);
  const kindParam = searchParams.get("kind");
  const initialKind: LessonKind =
    kindParam === "homework" || kindParam === "lesson"
      ? kindParam
      : (source?.kind ?? "lesson");

  return (
    <LessonFormBody
      key={`${editing ? "edit" : "new"}-${source?.id ?? "new"}-${initialKind}`}
      group={group}
      source={source}
      editing={Boolean(editing)}
      kind={initialKind}
      unitContents={unitContents}
      startUnitId={searchParams.get("unit") ?? undefined}
      startSectionId={searchParams.get("section") ?? undefined}
      fromDictionary={searchParams.get("dictionary") === "1"}
      startWorksheetId={searchParams.get(WORKSHEET_QUERY) ?? undefined}
    />
  );
};

type LessonFormBodyProps = {
  group: Group;
  source?: Lesson;
  /** The source is the lesson itself: save changes instead of creating a new one. */
  editing?: boolean;
  kind: LessonKind;
  unitContents: Record<string, UnitContent>;
  /** "?unit=…&section=…" from the course card: start on that unit's lesson 1.2. */
  startUnitId?: string;
  startSectionId?: string;
  /** "?dictionary=1": start with the words picked in the group's «Словник». */
  fromDictionary?: boolean;
  /** "?worksheet=<id>": start with this worksheet from the library. */
  startWorksheetId?: string;
};

/** Folders picked in the dictionary become the lesson's topics (one folder needs none). */
const dictionaryPickGroups = (pick: DictionaryPick): WordGroup[] =>
  pick.folders.length > 1
    ? pick.folders.map((folder, index) => ({
        id: `wg-dict-${index}`,
        title: folder.title,
        terms: folder.words.map((word) => word.term),
      }))
    : [];

/** "Професії · Транспорт", or the first ones and "…" when many folders were picked. */
const dictionaryPickTitle = (pick: DictionaryPick) => {
  const titles = pick.folders.map((folder) => folder.title);
  return titles.length > 3
    ? `${titles.slice(0, 3).join(" · ")} …`
    : titles.join(" · ");
};

/** A whole unit starts sorted by the book's lessons (1.1, 1.2…) when it has two or more with words. */
const unitWordGroups = (content: UnitContent | undefined): WordGroup[] => {
  const groups = groupsFromSections(
    content?.sections ?? [],
    (content?.vocabulary ?? []).map((item) => item.term),
  );
  return groups.length > 1 ? groups : [];
};

/** "kitchen — кухня" → "kitchen". */
const termOf = (line: string) => line.split("—")[0]?.trim() ?? line.trim();

const lineOf = (english: string, ukrainian: string) =>
  ukrainian ? `${english} — ${ukrainian}` : english;

/** Games built from the system's grammar bank; they need a grammar topic it knows. */
const GRAMMAR_GAME_IDS: GameId[] = [
  "missing-word",
  "word-order",
  "find-mistake",
  "grammar-path",
  "type-form",
  "fix-sentence",
];

const isLiveOnly = (id: GameId) =>
  GAMES.find((game) => game.id === id)?.liveOnly ?? false;

const LessonFormBody = ({
  group,
  source,
  editing = false,
  kind,
  unitContents,
  startUnitId,
  startSectionId,
  fromDictionary = false,
  startWorksheetId,
}: LessonFormBodyProps) => {
  const router = useRouter();
  const { books: ownBooks } = useTeacherState();
  const book = findBook(group.bookId, ownBooks);
  const upcomingLessonDates = nextLessonDates(
    group.scheduleDays ?? [],
    LESSON_DATE_CHOICES,
  );

  const [dictionaryPick] = useState(() =>
    fromDictionary && !source ? readDictionaryPick(group.id) : null,
  );
  const firstUnitId =
    (startUnitId && book?.units.some((unit) => unit.id === startUnitId)
      ? startUnitId
      : book?.units[0]?.id) ?? OWN_TOPIC;
  const startSection = source
    ? undefined
    : unitContents[firstUnitId]?.sections?.find(
        (section) => section.id === startSectionId,
      );
  const startTerms = new Set(
    (startSection?.words ?? []).map((term) => term.toLowerCase()),
  );
  const [unitId, setUnitId] = useState<string>(
    source
      ? (source.unitId ?? OWN_TOPIC)
      : dictionaryPick
        ? OWN_TOPIC
        : firstUnitId,
  );
  const [ownTopic, setOwnTopic] = useState(
    source && !source.unitId
      ? source.topic
      : dictionaryPick
        ? dictionaryPickTitle(dictionaryPick)
        : "",
  );
  // Words from the dictionary start as the teacher's own topic, nothing taken from a unit.
  const initialContent = dictionaryPick
    ? undefined
    : unitContents[source ? (source.unitId ?? "") : firstUnitId];
  // The teacher's own name for a lesson from the book; null follows the unit or its lesson 1.2.
  const [customTitle, setCustomTitle] = useState<string | null>(() => {
    if (!source?.unitId) return null;
    const autoTitles = [
      book?.units.find((unit) => unit.id === source.unitId)?.title ?? "",
      ...(initialContent?.sections ?? []).map((item) =>
        `${item.code} ${item.title}`.trim(),
      ),
    ];
    return autoTitles.includes(source.topic) ? null : source.topic;
  });
  const sourceTerms = new Set((source?.words ?? []).map(termOf));
  const [vocabIds, setVocabIds] = useState<string[]>(() =>
    (initialContent?.vocabulary ?? [])
      .filter((item) => !source || sourceTerms.has(item.term))
      .filter(
        (item) =>
          startTerms.size === 0 || startTerms.has(item.term.toLowerCase()),
      )
      .map((item) => item.id),
  );
  const [phraseIds, setPhraseIds] = useState<string[]>(() =>
    (initialContent?.phrases ?? [])
      .filter((item) => !source || sourceTerms.has(item.english))
      .map((item) => item.id),
  );
  // Editing or copying keeps every topic of the lesson, the unit's and the system's alike.
  const [grammarTitles, setGrammarTitles] = useState<string[]>(() =>
    source
      ? (source.grammarTopic ?? "")
          .split(" · ")
          .map((title) => title.trim())
          .filter(Boolean)
      : startSection?.grammar
        ? [startSection.grammar]
        : unitGrammars(initialContent)
            .map((block) => block.title)
            .filter(Boolean),
  );
  // Extra words the teacher types herself; when copying a lesson, the words that aren't in the unit.
  const [wordsText, setWordsText] = useState(() => {
    if (!source) {
      return dictionaryPick
        ? dictionaryPick.folders
            .flatMap((folder) => folder.words.map(wordLine))
            .join("\n")
        : "";
    }
    const known = new Set([
      ...(initialContent?.vocabulary ?? []).map((item) => item.term),
      ...(initialContent?.phrases ?? []).map((item) => item.english),
    ]);
    return source.words.filter((word) => !known.has(termOf(word))).join("\n");
  });
  // A lesson can be one part of the unit, e.g. "3.2 What are you doing?".
  const [sectionId, setSectionId] = useState<string | null>(
    () =>
      startSection?.id ??
      initialContent?.sections?.find(
        (section) =>
          source?.topic === `${section.code} ${section.title}`.trim(),
      )?.id ??
      null,
  );
  const [unitMaterialIds, setUnitMaterialIds] = useState<string[]>(() =>
    source
      ? (source.materials ?? []).map((material) => material.id)
      : (unitContents[firstUnitId]?.materials ?? []).map(
          (material) => material.id,
        ),
  );
  const [extraMaterials, setExtraMaterials] = useState<Material[]>(() => {
    if (!source) return [];
    const unitIds = new Set(
      (unitContents[source.unitId ?? ""]?.materials ?? []).map(
        (material) => material.id,
      ),
    );
    return (source.materials ?? []).filter(
      (material) => !unitIds.has(material.id),
    );
  });
  const [activities, setActivities] = useState<string[]>(
    source?.activities ?? [],
  );
  const [gameIds, setGameIds] = useState<GameId[]>(
    source
      ? source.gameIds.filter(
          (id) =>
            PLAYABLE_GAME_IDS.includes(id) &&
            (kind !== "homework" || !isLiveOnly(id)),
        )
      : [],
  );
  const [gameSettings, setGameSettings] = useState<
    Partial<Record<GameId, GameSettings>>
  >(source?.gameSettings ?? {});
  const [video, setVideo] = useState<LessonVideo>(
    () => source?.video ?? { url: "", tasks: [] },
  );
  const [listening, setListening] = useState<LessonListening>(
    () => source?.listening ?? emptyListening(),
  );
  const [worksheets, setWorksheets] = useState<LessonWorksheet[]>(
    source?.worksheets ?? [],
  );
  const [dueDate, setDueDate] = useState(() =>
    editing && source?.dueDate
      ? source.dueDate
      : dateInDays(DEFAULT_HOMEWORK_DAYS),
  );
  const [lessonDate, setLessonDate] = useState(() =>
    editing && source?.date
      ? source.date
      : (upcomingLessonDates[0] ?? todayIso()),
  );
  const [note, setNote] = useState(source?.note ?? "");
  const [writtenTask, setWrittenTask] = useState(
    editing ? (source?.writtenTask ?? "") : "",
  );
  const [presentationTheme, setPresentationTheme] = useState<PresentationTheme>(
    source?.slides?.theme ?? DEFAULT_PRESENTATION_THEME,
  );
  const [pickedStep, setPickedStep] = useState(1);
  /** Words taken from the group's «Словник», kept apart from the teacher's own typed words. */
  const [dictionaryLines, setDictionaryLines] = useState<string[]>([]);
  const [scenarioDraft, setScenarioDraft] = useState<ScenarioDraft>(() =>
    toScenarioDraft(source?.scenario),
  );
  // The lesson's own sentences for the grammar games, kept as editable text.
  const [practiceText, setPracticeText] = useState<PracticeText | null>(() =>
    source?.grammarPractice ? practiceToText(source.grammarPractice) : null,
  );
  const [practiceExamples, setPracticeExamples] = useState<string[]>(
    source?.grammarPractice?.examples ?? [],
  );
  const [origin, setOrigin] = useState<LessonOrigin>(
    source?.origin ?? "teacher",
  );
  const [wordGroups, setWordGroups] = useState<WordGroup[]>(() =>
    source
      ? (source.wordGroups ?? [])
      : dictionaryPick
        ? dictionaryPickGroups(dictionaryPick)
        : startSection
          ? []
          : unitWordGroups(unitContents[firstUnitId]),
  );
  const [errors, setErrors] = useState<FormErrors>({});

  const units = book?.units ?? [];
  const unitContent: UnitContent | undefined = unitContents[unitId];
  const unitMaterials =
    unitId === OWN_TOPIC ? [] : (unitContent?.materials ?? []);
  const selectedUnitId = unitId || (units[0]?.id ?? OWN_TOPIC);
  const isOwnTopic = selectedUnitId === OWN_TOPIC;
  const unitTitle =
    units.find((unit) => unit.id === selectedUnitId)?.title ?? "";
  const section = isOwnTopic
    ? undefined
    : unitContent?.sections?.find((item) => item.id === sectionId);
  const autoTitle = section
    ? `${section.code} ${section.title}`.trim()
    : unitTitle;
  const topic = isOwnTopic
    ? ownTopic.trim()
    : (customTitle ?? autoTitle).trim();
  // New lessons don't ask for these texts; an older one that already has them can still change or clear them.
  const hasNote = editing && Boolean(source?.note);
  const hasWrittenTask =
    editing && kind === "homework" && Boolean(source?.writtenTask);
  const titleLabel = kind === "homework" ? "Назва домашнього" : "Назва уроку";
  const pickedVocab = (unitContent?.vocabulary ?? [])
    .filter((item) => vocabIds.includes(item.id))
    .map((item) => lineOf(item.term, item.translation));
  const pickedPhrases = (unitContent?.phrases ?? [])
    .filter((item) => phraseIds.includes(item.id))
    .map((item) => lineOf(item.english, item.ukrainian));
  const words = isOwnTopic
    ? [...dictionaryLines, ...parseWords(wordsText)]
    : [
        ...pickedVocab,
        ...pickedPhrases,
        ...dictionaryLines,
        ...parseWords(wordsText),
      ];
  // Topics a game can play: those that have at least 2 of the lesson's words.
  const presentTerms = new Set(words.map((line) => termKey(termOf(line))));
  const topicOptions = wordGroups
    .map((item) => ({
      id: item.id,
      title: item.title.trim() || "Тема",
      count: item.terms.filter((term) => presentTerms.has(termKey(term)))
        .length,
    }))
    .filter((item) => item.count >= 2);
  /** «Словник»: the words go into the lesson and into a topic named after their folder. */
  const addDictionaryWords = (title: string, picked: LessonWord[]) => {
    const fresh = picked
      .filter((word) => !presentTerms.has(termKey(word.term)))
      .map((word) => lineOf(word.term, word.translation));
    setDictionaryLines((prev) => [...prev, ...fresh]);
    setWordGroups((prev) =>
      addToWordGroup(
        prev,
        title,
        picked.map((word) => word.term),
      ),
    );
    clearError("words");
  };
  /** Takes words out wherever they came from: the dictionary, the unit or the typed list. */
  const removeLessonWords = (keys: string[]) => {
    const out = new Set(keys);
    const isOut = (term: string) => out.has(termKey(term));
    setDictionaryLines((prev) => prev.filter((line) => !isOut(termOf(line))));
    setWordsText((prev) =>
      prev
        .split("\n")
        .filter((line) => !line.trim() || !isOut(termOf(line)))
        .join("\n"),
    );
    const vocabulary = unitContent?.vocabulary ?? [];
    setVocabIds((prev) =>
      prev.filter((id) => {
        const item = vocabulary.find((candidate) => candidate.id === id);
        return !item || !isOut(item.term);
      }),
    );
    const phrases = unitContent?.phrases ?? [];
    setPhraseIds((prev) =>
      prev.filter((id) => {
        const item = phrases.find((candidate) => candidate.id === id);
        return !item || !isOut(item.english);
      }),
    );
  };
  const isHomework = kind === "homework";

  const steps = lessonStepsOf({
    isHomework,
    date: isHomework ? dueDate : lessonDate,
    wordCount: words.length,
    gameCount: gameIds.length,
    materialCount:
      unitMaterialIds.length +
      extraMaterials.length +
      worksheets.length +
      activities.length,
    hasScenario: hasScenarioStages(scenarioDraft),
  });
  // Homework has no «Сценарій»: a step past the last one falls back to it.
  const step = Math.min(pickedStep, steps.length);
  const setStep = setPickedStep;
  const pickStep = (next: number) => {
    setPickedStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearError = (key: keyof FormErrors) => {
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const updateGameSettings = (game: Game, patch: Partial<GameSettings>) => {
    setGameSettings((prev) => ({
      ...prev,
      [game.id]: { ...(prev[game.id] ?? defaultSettingsFor(game)), ...patch },
    }));
  };

  const toggleGame = (id: GameId) => {
    setGameIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    clearError("games");
  };

  const grammarPractice = practiceText
    ? practiceFromText(practiceText, practiceExamples)
    : undefined;
  const hasGrammarSentences =
    grammarTopicsIn(grammarTitles.join(" · ")).length > 0 ||
    hasPracticeItems(grammarPractice);

  /** Fills the form with the AI draft; nothing is saved until the teacher presses save. */
  const applyDraft = (draft: LessonDraft, isSorted: boolean) => {
    const lower = (text: string) => text.trim().toLowerCase();
    const vocabulary = isOwnTopic ? [] : (unitContent?.vocabulary ?? []);
    const vocabByTerm = new Map(
      vocabulary.map((item) => [lower(item.term), item.id]),
    );
    const known = new Set(words.map((line) => lower(termOf(line))));
    const fromUnit = draft.words.flatMap((word) => {
      const id = vocabByTerm.get(lower(word.term));
      return id ? [id] : [];
    });
    setVocabIds((prev) => [...new Set([...prev, ...fromUnit])]);
    const extraLines = draft.words
      .filter(
        (word) =>
          word.term.trim() &&
          !vocabByTerm.has(lower(word.term)) &&
          !known.has(lower(word.term)),
      )
      .map((word) => lineOf(word.term.trim(), word.translation.trim()));
    if (extraLines.length > 0) {
      setWordsText((prev) =>
        [prev.trim(), ...extraLines].filter(Boolean).join("\n"),
      );
    }

    const systemTopic = findGrammarTopic(draft.grammar.systemTopicId);
    const grammarTitle = systemTopic?.title ?? draft.grammar.title.trim();
    if (grammarTitle) {
      setGrammarTitles((prev) =>
        prev.some(
          (title) =>
            lower(title) === lower(grammarTitle) ||
            (systemTopic && grammarTopicsIn(title)[0]?.id === systemTopic.id),
        )
          ? prev
          : [...prev, grammarTitle],
      );
    }
    if (isOwnTopic && !ownTopic.trim() && grammarTitle)
      setOwnTopic(grammarTitle);
    const practice = practiceFromDraft(draft, grammarTitle || topic);
    // Sorted material joins what is already there; a new draft replaces the old one.
    if (!isSorted || hasPracticeItems(practice)) {
      const next = practiceToText(practice);
      setPracticeText((prev) =>
        isSorted && prev ? joinPractice(prev, next) : next,
      );
      setPracticeExamples(practice.examples ?? []);
    }

    const suggested = draft.gameIds.filter(
      (id) => PLAYABLE_GAME_IDS.includes(id) && !(isHomework && isLiveOnly(id)),
    );
    setGameIds((prev) =>
      prev.length > 0
        ? [...new Set([...prev, ...suggested])]
        : interleaveGames([...new Set(suggested)]),
    );

    if (!isHomework) {
      const questions = draft.speakingQuestions
        .map((question) => question.trim())
        .filter(Boolean)
        .slice(0, SCENARIO_MAX_QUESTIONS);
      const exitTask = draft.exitTask.trim().slice(0, SCENARIO_EXIT_MAX_LENGTH);
      setScenarioDraft((prev) => ({
        ...prev,
        warmupOn: true,
        flashcards: true,
        explainOn: true,
        grammar: true,
        speakingOn: prev.speakingOn || questions.length > 0,
        questions: prev.questions.length > 0 ? prev.questions : questions,
        exitOn: prev.exitOn || Boolean(exitTask),
        exitTask: prev.exitTask.trim() ? prev.exitTask : exitTask,
      }));
    }
    setOrigin("ai");
    setErrors({});
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (isHomework && !dueDate) nextErrors.dueDate = "Вкажіть дедлайн";
    if (!isHomework && !lessonDate)
      nextErrors.lessonDate = "Вкажіть дату уроку";
    if (!topic) nextErrors.topic = "Напишіть назву";
    // The video game and worksheets bring their own content: words are needed only for the other games.
    const needsWords = gameIds.some(needsLessonWords);
    if (needsWords && words.length < MIN_WORDS) {
      nextErrors.words = `Для ігор потрібно щонайменше ${MIN_WORDS} слова (зараз ${words.length})`;
    }
    if (gameIds.includes("video-quiz")) {
      if (!youtubeIdOf(video.url))
        nextErrors.video = "Вставте посилання на відео з YouTube";
      else if (!video.tasks.some(isCompleteTask))
        nextErrors.video =
          "Додайте хоча б одне завдання: питання з правильним варіантом або текст з [пропусками]";
    }
    if (gameIds.includes("listening-story") && !isPlayableListening(listening))
      nextErrors.listening = hasSound(listening)
        ? `Додайте щонайменше ${MIN_LISTENING_ITEMS} речення зі словом у [дужках]`
        : "Оберіть готове аудіювання, завантажте запис або напишіть текст";
    if (gameIds.length === 0 && worksheets.length === 0)
      nextErrors.games = "Оберіть хоча б одну гру або додайте воркшіт";
    else if (
      gameIds.includes("write-sentence") &&
      grammarTopicsIn(grammarTitles.join(" · ")).length === 0 &&
      (grammarPractice?.order.length ?? 0) === 0 &&
      !words.some((line) => termOf(line).split(/\s+/).length >= 3)
    ) {
      nextErrors.games =
        "Для «Напиши речення» оберіть тему граматики або додайте до слів хоча б одне речення";
    } else if (
      gameIds.some((id) => GRAMMAR_GAME_IDS.includes(id)) &&
      !hasGrammarSentences
    ) {
      nextErrors.games =
        "Для ігор з граматикою оберіть тему граматики або додайте свої речення (крок 2)";
    }
    setErrors(nextErrors);

    const firstError = (
      Object.keys(ERROR_FOCUS_TARGETS) as (keyof FormErrors)[]
    ).find((key) => nextErrors[key]);
    if (firstError) {
      setStep(ERROR_STEPS[firstError]);
      // The step with the error shows on the next render; focus its field then.
      requestAnimationFrame(() =>
        document.getElementById(ERROR_FOCUS_TARGETS[firstError])?.focus(),
      );
      return;
    }

    const lessonMaterials = [
      ...unitMaterials.filter((material) =>
        unitMaterialIds.includes(material.id),
      ),
      ...extraMaterials,
    ];
    const savedGroups = cleanWordGroups(wordGroups, words);
    const savedGroupIds = new Set((savedGroups ?? []).map((item) => item.id));
    const lesson = {
      groupId: group.id,
      kind,
      unitId: isOwnTopic ? null : selectedUnitId,
      topic,
      words,
      wordGroups: savedGroups,
      gameIds,
      gameSettings: Object.fromEntries(
        gameIds.map((id) => {
          const game = GAMES.find((item) => item.id === id);
          const settings =
            gameSettings[id] ??
            (game ? defaultSettingsFor(game) : DEFAULT_GAME_SETTINGS);
          const wordGroupId =
            settings.wordGroupId && savedGroupIds.has(settings.wordGroupId)
              ? settings.wordGroupId
              : undefined;
          return [id, { ...settings, wordGroupId }];
        }),
      ),
      dueDate: isHomework ? dueDate : null,
      date: isHomework ? null : lessonDate,
      note: (hasNote && note.trim()) || undefined,
      writtenTask: (hasWrittenTask && writtenTask.trim()) || undefined,
      grammarTopic:
        grammarTitles.length > 0 ? grammarTitles.join(" · ") : undefined,
      materials: lessonMaterials,
      activities,
      grammarPractice,
      origin,
      video: gameIds.includes("video-quiz")
        ? {
            url: video.url.trim(),
            start: video.start || undefined,
            end:
              video.end && video.end > (video.start ?? 0)
                ? video.end
                : undefined,
            tasks: video.tasks.filter(isCompleteTask).map(cleanTask),
          }
        : undefined,
      listening: gameIds.includes("listening-story")
        ? cleanListening(listening)
        : undefined,
      worksheets: worksheets.length > 0 ? worksheets : undefined,
      slides: isHomework
        ? source?.slides
        : { ...source?.slides, theme: presentationTheme },
      scenario: isHomework
        ? undefined
        : fromScenarioDraft(
            {
              ...scenarioDraft,
              wordGroupId: savedGroupIds.has(scenarioDraft.wordGroupId)
                ? scenarioDraft.wordGroupId
                : "",
            },
            lessonMaterials,
            grammarTitles.length > 0,
          ),
    };
    if (editing && source) updateLesson(source.id, lesson);
    else addLesson(lesson);
    router.push(`/teacher/groups/${group.id}`);
  };

  // A ready lesson of the catalog («ready-winter» → «winter»): it can also be shown as it is, without saving.
  const readyId =
    !editing && source?.id.startsWith("ready-")
      ? source.id.slice("ready-".length)
      : undefined;

  return (
    <>
      <PageHeader
        title={
          editing
            ? isHomework
              ? "Редагувати домашнє"
              : "Редагувати урок"
            : source?.id.startsWith("ready-")
              ? "Готовий урок"
              : source
                ? isHomework
                  ? "Задати додому"
                  : "Копія уроку"
                : isHomework
                  ? "Нове домашнє"
                  : "Новий урок"
        }
        description={
          editing
            ? "Зміни діти побачать одразу"
            : readyId
              ? "Ваша копія: змініть, що треба, і збережіть."
              : source
                ? `На основі «${source.topic}»`
                : undefined
        }
        back={{ href: `/teacher/groups/${group.id}`, label: group.name }}
        actions={
          readyId && (
            <ButtonLink href={`/present/ready/${readyId}?group=${group.id}`}>
              <Presentation
                aria-hidden="true"
                className="size-5"
                strokeWidth={2.5}
              />
              Показати на уроці
            </ButtonLink>
          )
        }
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-6 pb-6"
      >
        <StepNav steps={steps} current={step} onPick={pickStep} />

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0">
            <Card hidden={step !== 1}>
              <StepHeader
                step={1}
                title={isHomework ? "Домашнє і термін" : "Урок і дата"}
              />
              {!isHomework && (
                <WhenPicker
                  legend="Коли урок"
                  tone="brand"
                  inputId="lesson-date"
                  choices={[
                    ...new Set([todayIso(), ...upcomingLessonDates]),
                  ].map((date) => ({
                    value: date,
                    label:
                      date === todayIso() ? "Сьогодні" : formatShortDay(date),
                  }))}
                  value={lessonDate}
                  onChange={(date) => {
                    setLessonDate(date);
                    clearError("lessonDate");
                  }}
                  error={errors.lessonDate}
                  hint={
                    upcomingLessonDates.length === 0
                      ? "Додайте групі розклад, і тут будуть дні занять"
                      : undefined
                  }
                />
              )}

              {isHomework && (
                <WhenPicker
                  legend="Коли здати"
                  tone="lime"
                  inputId="due-date"
                  choices={DUE_PRESETS.map((preset) => ({
                    value: dateInDays(preset.days),
                    label: preset.label,
                  }))}
                  value={dueDate}
                  min={toDateInputValue(new Date())}
                  onChange={(date) => {
                    setDueDate(date);
                    clearError("dueDate");
                  }}
                  error={errors.dueDate}
                />
              )}
            </Card>

            <Card hidden={step !== 2}>
              <StepHeader
                step={2}
                title="Тема і слова"
                hint={bookTitle(group.bookId, group.customBookTitle, ownBooks)}
              />
              <div className="flex flex-col gap-5">
                <StepBlock
                  title={isHomework ? "Про що домашнє" : "Про що урок"}
                >
                  <div className="flex flex-col gap-5">
                    <div className="grid grid-cols-2 items-start gap-5">
                      <div className="flex flex-col gap-2">
                        {!isOwnTopic && (
                          <Field
                            label={titleLabel}
                            htmlFor="own-topic"
                            error={errors.topic}
                          >
                            <TextInput
                              id="own-topic"
                              icon={PenLine}
                              className="bg-surface-card"
                              value={customTitle ?? autoTitle}
                              maxLength={120}
                              onChange={(event) => {
                                setCustomTitle(event.target.value);
                                clearError("topic");
                              }}
                              aria-invalid={Boolean(errors.topic)}
                              aria-describedby={
                                errors.topic ? "own-topic-error" : undefined
                              }
                              autoComplete="off"
                            />
                          </Field>
                        )}
                        {!isOwnTopic && customTitle !== null && (
                          <button
                            type="button"
                            onClick={() => setCustomTitle(null)}
                            className="self-start text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
                          >
                            Повернути назву з книги
                          </button>
                        )}
                        {isOwnTopic && (
                          <Field
                            label={titleLabel}
                            htmlFor="own-topic"
                            error={errors.topic}
                          >
                            <TextInput
                              id="own-topic"
                              icon={PenLine}
                              className="bg-surface-card"
                              value={ownTopic}
                              placeholder="Food, My house, професії"
                              maxLength={120}
                              onChange={(event) => {
                                setOwnTopic(event.target.value);
                                clearError("topic");
                              }}
                              aria-invalid={Boolean(errors.topic)}
                              aria-describedby={
                                errors.topic ? "own-topic-error" : undefined
                              }
                              autoComplete="off"
                            />
                          </Field>
                        )}
                      </div>
                      <Field label="Юніт" htmlFor="unit">
                        <Select
                          id="unit"
                          icon={BookOpen}
                          className="bg-surface-card"
                          value={selectedUnitId}
                          onChange={(event) => {
                            const next = event.target.value;
                            const content = unitContents[next];
                            setUnitId(next);
                            setSectionId(null);
                            setWordGroups(unitWordGroups(content));
                            setUnitMaterialIds(
                              (content?.materials ?? []).map(
                                (material) => material.id,
                              ),
                            );
                            // A new unit starts with everything it holds selected; the teacher's own words stay.
                            setVocabIds(
                              (content?.vocabulary ?? []).map(
                                (item) => item.id,
                              ),
                            );
                            setPhraseIds(
                              (content?.phrases ?? []).map((item) => item.id),
                            );
                            setGrammarTitles(
                              unitGrammars(content)
                                .map((block) => block.title)
                                .filter(Boolean),
                            );
                          }}
                        >
                          {units.map((unit) => (
                            <option key={unit.id} value={unit.id}>
                              {unit.title}
                            </option>
                          ))}
                          <option value={OWN_TOPIC}>Своя тема</option>
                        </Select>
                        {!isOwnTopic && (
                          <UnitLink
                            unitId={selectedUnitId}
                            content={unitContent}
                          />
                        )}
                      </Field>
                    </div>
                    {!isOwnTopic &&
                      (unitContent?.sections?.length ?? 0) > 0 && (
                        <SectionPicker
                          sections={unitContent?.sections ?? []}
                          selectedId={sectionId}
                          onSelect={(next) => {
                            setSectionId(next?.id ?? null);
                            setWordGroups(
                              next ? [] : unitWordGroups(unitContent),
                            );
                            const vocabulary = unitContent?.vocabulary ?? [];
                            const terms = new Set(
                              (next?.words ?? []).map((term) =>
                                term.toLowerCase(),
                              ),
                            );
                            setVocabIds(
                              vocabulary
                                .filter(
                                  (item) =>
                                    terms.size === 0 ||
                                    terms.has(item.term.toLowerCase()),
                                )
                                .map((item) => item.id),
                            );
                            if (next?.grammar) setGrammarTitles([next.grammar]);
                            else if (!next)
                              setGrammarTitles(
                                unitGrammars(unitContent)
                                  .map((block) => block.title)
                                  .filter(Boolean),
                              );
                            clearError("words");
                          }}
                        />
                      )}
                    {hasNote && (
                      <Field
                        label="Повідомлення дітям"
                        htmlFor="note"
                        hint="Діти побачать його перед іграми"
                      >
                        <TextInput
                          id="note"
                          icon={MessageSquareText}
                          value={note}
                          maxLength={NOTE_MAX_LENGTH}
                          onChange={(event) => setNote(event.target.value)}
                          placeholder="Необов’язково. Наприклад: спершу повтори слова, потім грай"
                          className="bg-surface-card"
                          aria-describedby="note-hint"
                        />
                      </Field>
                    )}
                    {hasWrittenTask && (
                      <Field
                        label="Завдання в зошиті"
                        htmlFor="written-task"
                        hint="Діти надішлють фото у «Вхідні»"
                      >
                        <TextArea
                          id="written-task"
                          icon={Camera}
                          value={writtenTask}
                          maxLength={NOTE_MAX_LENGTH}
                          onChange={(event) =>
                            setWrittenTask(event.target.value)
                          }
                          placeholder="Необов’язково. Workbook, с. 12, вправи 1–3"
                          className="min-h-20"
                          aria-describedby="written-task-hint"
                        />
                      </Field>
                    )}
                  </div>
                </StepBlock>
                <StepBlock
                  title="Слова"
                  hint={
                    words.length < MIN_WORDS
                      ? `Щонайменше ${MIN_WORDS}`
                      : undefined
                  }
                  badge={`${words.length} ${pluralWords(words.length)}`}
                >
                  <DictionaryWordsPicker
                    groupId={group.id}
                    unitId={isOwnTopic ? undefined : selectedUnitId}
                    presentKeys={presentTerms}
                    onAdd={addDictionaryWords}
                    onRemove={removeLessonWords}
                  />
                  {errors.words && (
                    <p
                      role="alert"
                      className="mt-3 text-sm font-semibold text-ink-danger"
                    >
                      {errors.words}
                    </p>
                  )}
                  <div className="mt-4 flex flex-col gap-4">
                    {!isOwnTopic && unitContent && (
                      <UnitContentPicker
                        parts={["phrases"]}
                        content={unitContent}
                        vocabIds={vocabIds}
                        onVocabChange={setVocabIds}
                        phraseIds={phraseIds}
                        onPhrasesChange={(ids) => {
                          setPhraseIds(ids);
                          clearError("words");
                        }}
                        grammarTitles={grammarTitles}
                        onGrammarChange={setGrammarTitles}
                      />
                    )}
                  </div>
                </StepBlock>
                <StepBlock title="Граматика">
                  <div className="flex flex-col gap-4">
                    <GrammarBlock
                      titles={grammarTitles}
                      unitGrammars={
                        isOwnTopic
                          ? []
                          : unitGrammars(unitContent).filter(
                              (block) => block.title,
                            )
                      }
                      ownTitle={grammarPractice?.title}
                      onChange={setGrammarTitles}
                    />
                    {practiceText ? (
                      <GrammarPracticeEditor
                        value={practiceText}
                        onChange={(patch) =>
                          setPracticeText((prev) =>
                            prev ? { ...prev, ...patch } : prev,
                          )
                        }
                        onRemove={() => {
                          setPracticeText(null);
                          setPracticeExamples([]);
                        }}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setPracticeText(
                            practiceToText({
                              title: grammarTitles[0] ?? "",
                              choose: [],
                              order: [],
                              mistakes: [],
                            }),
                          )
                        }
                        className="inline-flex items-center gap-1.5 self-start rounded-full px-2 py-1 text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
                      >
                        <Plus
                          aria-hidden="true"
                          className="size-4"
                          strokeWidth={2.5}
                        />
                        Свої речення
                      </button>
                    )}
                  </div>
                </StepBlock>
              </div>
              <AiDraftPanel
                key={isOwnTopic ? "own" : selectedUnitId}
                groupLevel={group.currentLevel}
                onDraft={applyDraft}
                request={{
                  kind,
                  source: isOwnTopic ? "own" : "book",
                  topic: isOwnTopic
                    ? topic
                    : [unitTitle, unitContent?.topic, section && autoTitle]
                        .filter(Boolean)
                        .join(" · "),
                  words: words.slice(0, 80).map((line) => line.slice(0, 120)),
                  grammar: grammarTitles.slice(0, 6),
                }}
              />
              {origin === "ai" && (
                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
                  <LessonOriginBadge lesson={{ origin }} />
                  <button
                    type="button"
                    onClick={() => setOrigin("teacher")}
                    className="font-bold text-ink-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    Позначити як авторський
                  </button>
                </div>
              )}
            </Card>

            <Card hidden={step !== 3}>
              <StepHeader
                step={3}
                title="У що граємо"
                hint="План і порядок — справа"
              />
              {errors.games && (
                <p
                  id="games-error"
                  role="alert"
                  className="mb-4 text-sm font-semibold text-ink-danger"
                >
                  {errors.games}
                </p>
              )}
              <GamesPicker
                gameIds={gameIds}
                isHomework={isHomework}
                onToggle={toggleGame}
                settingsOf={(game) =>
                  gameSettings[game.id] ?? defaultSettingsFor(game)
                }
                onSettingsChange={updateGameSettings}
                topics={topicOptions}
                describedBy={errors.games ? "games-error" : undefined}
              />
              {gameIds.includes("listening-story") && (
                <ListeningEditor
                  value={listening}
                  onChange={(next) => {
                    setListening(next);
                    clearError("listening");
                  }}
                  error={errors.listening}
                />
              )}
              {gameIds.includes("video-quiz") && (
                <VideoQuizEditor
                  value={video}
                  onChange={(next) => {
                    setVideo(next);
                    clearError("video");
                  }}
                  error={errors.video}
                />
              )}
            </Card>

            <Card hidden={step !== 4}>
              <StepHeader step={4} title="Матеріали" />
              <div className="flex flex-col gap-6">
                <WorksheetsPicker
                  value={worksheets}
                  onChange={(next) => {
                    setWorksheets(next);
                    clearError("games");
                  }}
                  startWorksheetId={startWorksheetId}
                />
                {unitMaterials.length > 0 && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-bold text-ink">
                      З юніту
                    </legend>
                    <ul className="flex flex-col gap-2">
                      {unitMaterials.map((material) => (
                        <li key={material.id}>
                          <label className="flex cursor-pointer items-center gap-3 rounded-[16px] border-2 border-line px-3 py-2 has-checked:border-brand-500 has-checked:bg-brand-50 has-focus-visible:shadow-focus">
                            <input
                              type="checkbox"
                              checked={unitMaterialIds.includes(material.id)}
                              onChange={() =>
                                setUnitMaterialIds((prev) =>
                                  prev.includes(material.id)
                                    ? prev.filter((id) => id !== material.id)
                                    : [...prev, material.id],
                                )
                              }
                              className="sr-only"
                            />
                            <MaterialIcon url={material.url} />
                            <span className="min-w-0 flex-1 truncate font-bold text-ink">
                              {material.title || material.url}
                            </span>
                            <CheckMark
                              checked={unitMaterialIds.includes(material.id)}
                            />
                          </label>
                        </li>
                      ))}
                    </ul>
                  </fieldset>
                )}
                <div>
                  <p className="mb-2 text-sm font-bold text-ink">Посилання</p>
                  <MaterialsEditor
                    idPrefix="lesson-material"
                    materials={extraMaterials}
                    onChange={setExtraMaterials}
                  />
                </div>
                <ActivitiesEditor
                  activities={activities}
                  onChange={setActivities}
                />
              </div>
            </Card>

            {!isHomework && (
              <Card hidden={step !== 5}>
                <StepHeader
                  step={5}
                  title="Сценарій уроку"
                  hint="Кожен етап — окремий екран на уроці"
                />
                <PresentationThemePicker
                  value={presentationTheme}
                  onChange={setPresentationTheme}
                />
                <ScenarioEditor
                  draft={scenarioDraft}
                  onChange={(patch) =>
                    setScenarioDraft((prev) => ({ ...prev, ...patch }))
                  }
                  materials={[
                    ...unitMaterials.filter((material) =>
                      unitMaterialIds.includes(material.id),
                    ),
                    ...extraMaterials,
                  ]}
                  hasGrammar={grammarTitles.length > 0}
                  gameCount={gameIds.length}
                  topics={topicOptions}
                />
              </Card>
            )}
          </div>
          <LessonTicket
            kindTitle={isHomework ? "Домашнє" : "Урок"}
            topic={topic}
            day={ticketDay(isHomework, isHomework ? dueDate : lessonDate)}
            words={words.map(termOf)}
            grammar={grammarTitles}
            gameIds={gameIds}
            onGamesChange={setGameIds}
            onPickStep={pickStep}
          />
        </div>

        <SummaryBar
          back={
            <BackStepButton steps={steps} current={step} onPick={pickStep} />
          }
          next={
            <NextStepButton steps={steps} current={step} onPick={pickStep} />
          }
          submitLabel={
            editing
              ? "Зберегти зміни"
              : isHomework
                ? "Зберегти домашнє"
                : "Зберегти урок"
          }
        />
      </form>
    </>
  );
};

type LessonStepsInput = {
  isHomework: boolean;
  date: string;
  wordCount: number;
  gameCount: number;
  materialCount: number;
  hasScenario: boolean;
};

const OPTIONAL = "необов’язково";

const lessonStepsOf = ({
  isHomework,
  date,
  wordCount,
  gameCount,
  materialCount,
  hasScenario,
}: LessonStepsInput): LessonStep[] => {
  const day =
    date === todayIso() ? "сьогодні" : date ? formatShortDay(date) : "";
  const steps: LessonStep[] = [
    {
      number: 1,
      title: isHomework ? "Домашнє і термін" : "Урок і дата",
      status: day ? (isHomework ? `здати ${day}` : day) : "оберіть дату",
      isDone: Boolean(date),
    },
    {
      number: 2,
      title: "Тема і слова",
      status: `${wordCount} ${pluralWords(wordCount)}`,
      isDone: wordCount >= MIN_WORDS,
    },
    {
      number: 3,
      title: "Ігри",
      status: `${gameCount} ${pluralGames(gameCount)}`,
      isDone: gameCount > 0,
    },
    {
      number: 4,
      title: "Матеріали",
      status: materialCount > 0 ? `додано: ${materialCount}` : OPTIONAL,
      isDone: materialCount > 0,
    },
    {
      number: 5,
      title: "Сценарій",
      status: hasScenario ? "є етапи" : OPTIONAL,
      isDone: hasScenario,
    },
  ];
  return isHomework ? steps.slice(0, 4) : steps;
};

const hasScenarioStages = (draft: ScenarioDraft) =>
  draft.warmupOn ||
  draft.songOn ||
  draft.explainOn ||
  draft.speakingOn ||
  draft.exitOn;

/** Every step has its own colour and icon, so the teacher sees at once where she is. */
const STEP_LOOKS: Record<number, { box: string; icon: LucideIcon }> = {
  1: { box: "bg-brand-100 text-brand-700", icon: CalendarDays },
  2: { box: "bg-sky-100 text-sky-700", icon: BookOpen },
  3: { box: "bg-lime-200 text-lime-700", icon: Gamepad2 },
  4: { box: "bg-peach-100 text-peach-700", icon: Paperclip },
  5: { box: "bg-pink-100 text-pink-700", icon: Presentation },
};

type StepHeaderProps = { step: number; title: string; hint?: string };

const StepHeader = ({ step, title, hint }: StepHeaderProps) => {
  const look = STEP_LOOKS[step];
  if (!look) return null;

  return (
    <header
      className={cn(
        "-mx-7 -mt-7 mb-6 flex items-center gap-4 rounded-t-card px-7 py-5",
        look.box,
      )}
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-[16px] bg-surface-card">
        <look.icon aria-hidden="true" className="size-6" strokeWidth={2.5} />
      </span>
      <div>
        <h2 className="font-display text-2xl font-bold text-ink">
          <span className="sr-only">Крок {step}: </span>
          {title}
        </h2>
        {hint && (
          <p className="mt-0.5 text-sm font-semibold text-ink-muted">{hint}</p>
        )}
      </div>
    </header>
  );
};

const ticketDay = (isHomework: boolean, date: string) => {
  if (!date) return "Дату ще не обрано";
  const day = date === todayIso() ? "сьогодні" : formatShortDay(date);
  return isHomework ? `Здати: ${day}` : `Коли: ${day}`;
};

const DATE_TONES = {
  brand: {
    box: "bg-brand-50",
    chip: "border-brand-200 hover:bg-brand-100 aria-pressed:border-brand-600 aria-pressed:bg-brand-600 aria-pressed:text-white",
  },
  lime: {
    box: "bg-lime-100",
    chip: "border-lime-300 hover:bg-lime-200 aria-pressed:border-lime-700 aria-pressed:bg-lime-300",
  },
};

type WhenPickerProps = {
  legend: string;
  tone: keyof typeof DATE_TONES;
  inputId: string;
  choices: { value: string; label: string }[];
  value: string;
  min?: string;
  onChange: (date: string) => void;
  error?: string;
  hint?: string;
};

/** Quick day buttons and a date field in one row: «Сьогодні · Пт 19 груд. · або [дата]». */
const WhenPicker = ({
  legend,
  tone,
  inputId,
  choices,
  value,
  min,
  onChange,
  error,
  hint,
}: WhenPickerProps) => (
  <fieldset className={cn("mt-6 rounded-[20px] p-5", DATE_TONES[tone].box)}>
    <legend className="sr-only">{legend}</legend>
    <p aria-hidden="true" className="mb-3 text-sm font-bold text-ink">
      {legend}
    </p>
    <div className="flex flex-wrap items-center gap-3">
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          aria-pressed={value === choice.value}
          onClick={() => onChange(choice.value)}
          className={cn(
            "h-12 rounded-full border-2 bg-surface-card px-5 font-bold text-ink transition-[transform,background-color] focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
            DATE_TONES[tone].chip,
          )}
        >
          {choice.label}
        </button>
      ))}
      <span
        aria-hidden="true"
        className="px-1 text-sm font-bold text-ink-muted"
      >
        або
      </span>
      <div className="w-64">
        <CalendarField
          id={inputId}
          label={`${legend}: інша дата`}
          value={value}
          min={min}
          onChange={onChange}
          markedDates={choices.map((choice) => choice.value)}
          isInvalid={Boolean(error)}
          describedBy={error ? `${inputId}-error` : undefined}
        />
      </div>
    </div>
    {error && (
      <p
        id={`${inputId}-error`}
        className="mt-2 text-sm font-semibold text-ink-danger"
      >
        {error}
      </p>
    )}
    {hint && <p className="mt-3 text-xs text-ink-muted">{hint}</p>}
  </fieldset>
);

type StepBlockProps = {
  title: string;
  hint?: string;
  /** A short count next to the title, e.g. «12 слів». */
  badge?: string;
  children: ReactNode;
};

/** One part of a busy step, with its own heading, so the step reads in blocks. */
const StepBlock = ({ title, hint, badge, children }: StepBlockProps) => (
  <section className="rounded-[20px] border-2 border-line p-5">
    <header className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
        {hint && <p className="mt-0.5 text-sm text-ink-muted">{hint}</p>}
      </div>
      {badge && <Badge tone="brand">{badge}</Badge>}
    </header>
    {children}
  </section>
);

type SummaryBarProps = {
  /** «Назад» / «Далі» between the steps. */
  back: ReactNode;
  next: ReactNode;
  submitLabel: string;
};

/** Stays at the bottom: the step buttons and «Зберегти» from any step. */
const SummaryBar = ({ back, next, submitLabel }: SummaryBarProps) => (
  <div className="sticky bottom-4 z-10 flex items-center gap-3 rounded-full border-2 border-brand-200 bg-surface-card p-2.5">
    {back}
    <span className="flex-1" />
    {next}
    <Button type="submit" className="shrink-0">
      {submitLabel}
    </Button>
  </div>
);

type UnitLinkProps = { unitId: string; content?: UnitContent };

/** Under the unit's field: fill the empty unit, or change the filled one. */
const UnitLink = ({ unitId, content }: UnitLinkProps) => {
  const isEmpty =
    !content ||
    (content.vocabulary.length === 0 &&
      unitGrammars(content).length === 0 &&
      !content.phrases?.length);

  return (
    <Link
      href={`/teacher/units/${unitId}`}
      target="_blank"
      className="self-start text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
    >
      {isEmpty ? "Заповнити юніт" : "Редагувати юніт"}
      <span className="sr-only"> (відкриється в новій вкладці)</span>
    </Link>
  );
};

type UnitContentPart = "vocabulary" | "phrases" | "grammar";

type UnitContentPickerProps = {
  /** Which parts of the unit to offer here; the words come from «Словник» instead. */
  parts: UnitContentPart[];
  content: UnitContent;
  vocabIds: string[];
  onVocabChange: (ids: string[]) => void;
  phraseIds: string[];
  onPhrasesChange: (ids: string[]) => void;
  grammarTitles: string[];
  onGrammarChange: (titles: string[]) => void;
};

/** Choose what this lesson takes from the unit: which words, phrases and grammar topics. */
const UnitContentPicker = ({
  parts,
  content,
  vocabIds,
  onVocabChange,
  phraseIds,
  onPhrasesChange,
  grammarTitles,
  onGrammarChange,
}: UnitContentPickerProps) => {
  const toggle = (list: string[], value: string) =>
    list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];
  const phrases = content.phrases ?? [];
  const grammars = unitGrammars(content).filter((block) => block.title);
  // The unit's words by its lessons in the book (1.1, 1.2…), so a whole topic is one click.
  const placed = new Set<string>();
  const bySection = (content.sections ?? []).map((section) => {
    const keys = new Set(section.words.map(termKey));
    const items = content.vocabulary.filter((item) => {
      const key = termKey(item.term);
      if (!keys.has(key) || placed.has(key)) return false;
      placed.add(key);
      return true;
    });
    return {
      key: section.id,
      title: `${section.code} ${section.title}`.trim(),
      items,
    };
  });
  const unplaced = content.vocabulary.filter(
    (item) => !placed.has(termKey(item.term)),
  );
  const vocabSections = [
    ...bySection,
    { key: "other", title: "Інші слова", items: unplaced },
  ].filter((part) => part.items.length > 0);

  const shows = (part: UnitContentPart) =>
    parts.includes(part) &&
    (part === "vocabulary"
      ? content.vocabulary.length > 0
      : part === "phrases"
        ? phrases.length > 0
        : grammars.length > 0);
  if (!parts.some(shows)) return null;

  return (
    <div className="flex flex-col gap-4 rounded-[18px] border-2 border-line p-4">
      {shows("vocabulary") && (
        <PickerGroup
          title="Слова"
          selected={vocabIds.length}
          total={content.vocabulary.length}
          onAll={() => onVocabChange(content.vocabulary.map((item) => item.id))}
          onNone={() => onVocabChange([])}
        >
          {vocabSections.length > 1
            ? vocabSections.map((part) => {
                const ids = part.items.map((item) => item.id);
                const allIn = ids.every((id) => vocabIds.includes(id));
                return (
                  <div
                    key={part.key}
                    role="group"
                    aria-label={part.title}
                    className="flex w-full flex-col gap-1.5 rounded-[14px] bg-surface-card p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-ink">
                        {part.title}{" "}
                        <span className="font-semibold text-ink-muted tabular-nums">
                          · {ids.filter((id) => vocabIds.includes(id)).length} /{" "}
                          {ids.length}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onVocabChange(
                            allIn
                              ? vocabIds.filter((id) => !ids.includes(id))
                              : [...new Set([...vocabIds, ...ids])],
                          )
                        }
                        className="text-xs font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
                      >
                        {allIn ? "Прибрати тему" : "Уся тема"}
                        <span className="sr-only"> «{part.title}»</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {part.items.map((item) => (
                        <PickerChip
                          key={item.id}
                          pressed={vocabIds.includes(item.id)}
                          onClick={() =>
                            onVocabChange(toggle(vocabIds, item.id))
                          }
                        >
                          {item.emoji && (
                            <span aria-hidden="true">{item.emoji}</span>
                          )}
                          {item.term}
                        </PickerChip>
                      ))}
                    </div>
                  </div>
                );
              })
            : content.vocabulary.map((item) => (
                <PickerChip
                  key={item.id}
                  pressed={vocabIds.includes(item.id)}
                  onClick={() => onVocabChange(toggle(vocabIds, item.id))}
                >
                  {item.emoji && <span aria-hidden="true">{item.emoji}</span>}
                  {item.term}
                </PickerChip>
              ))}
        </PickerGroup>
      )}

      {shows("phrases") && (
        <PickerGroup
          title="Фрази з юніту"
          selected={phraseIds.length}
          total={phrases.length}
          onAll={() => onPhrasesChange(phrases.map((item) => item.id))}
          onNone={() => onPhrasesChange([])}
        >
          {phrases.map((item) => (
            <PickerChip
              key={item.id}
              pressed={phraseIds.includes(item.id)}
              onClick={() => onPhrasesChange(toggle(phraseIds, item.id))}
            >
              {item.english}
            </PickerChip>
          ))}
        </PickerGroup>
      )}

      {shows("grammar") && (
        <PickerGroup
          title="З юніту книги"
          selected={grammarTitles.length}
          total={grammars.length}
        >
          {grammars.map((block) => (
            <PickerChip
              key={block.title}
              pressed={grammarTitles.includes(block.title)}
              onClick={() =>
                onGrammarChange(toggle(grammarTitles, block.title))
              }
            >
              {block.title}
            </PickerChip>
          ))}
        </PickerGroup>
      )}
    </div>
  );
};

type PickerGroupProps = {
  title: string;
  selected: number;
  total: number;
  onAll?: () => void;
  onNone?: () => void;
  children: ReactNode;
};

const PickerGroup = ({
  title,
  selected,
  total,
  onAll,
  onNone,
  children,
}: PickerGroupProps) => (
  <div role="group" aria-label={title}>
    <div className="mb-2 flex items-center justify-between gap-3">
      <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
        {title}{" "}
        <span className="tabular-nums">
          {selected} / {total}
        </span>
      </p>
      {onAll && onNone && (
        <div className="flex gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={onAll}
            className="text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            Усі
          </button>
          <button
            type="button"
            onClick={onNone}
            className="text-ink-muted hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            Жодного
          </button>
        </div>
      )}
    </div>
    <div className="flex flex-wrap gap-1.5">{children}</div>
  </div>
);

const PickerChip = ({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button
    type="button"
    aria-pressed={pressed}
    onClick={onClick}
    className="inline-flex items-center gap-1 rounded-full border-2 border-line-control bg-surface-card px-3 py-1 text-sm font-bold text-ink-muted transition-[transform,background-color] hover:text-ink focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97] aria-pressed:border-brand-600 aria-pressed:bg-brand-600 aria-pressed:text-white"
  >
    {pressed && (
      <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
    )}
    {children}
  </button>
);

type ActivitiesEditorProps = {
  activities: string[];
  onChange: (activities: string[]) => void;
};

const ActivitiesEditor = ({ activities, onChange }: ActivitiesEditorProps) => {
  const [draft, setDraft] = useState("");

  const add = () => {
    const value = draft.trim();
    if (!value) return;
    onChange([...activities, value]);
    setDraft("");
  };

  return (
    <div>
      <p className="mb-2 flex items-center gap-2 text-sm font-bold text-ink">
        <ListChecks
          aria-hidden="true"
          className="size-4 text-brand-600"
          strokeWidth={2.25}
        />
        Інші заняття
      </p>
      {activities.length > 0 && (
        <ul className="mb-2 flex flex-col gap-2">
          {activities.map((activity, index) => (
            <li
              key={`${activity}-${index}`}
              className="flex items-center gap-3 rounded-[16px] bg-surface-muted px-4 py-2"
            >
              <span className="min-w-0 flex-1 text-ink">{activity}</span>
              <button
                type="button"
                onClick={() =>
                  onChange(
                    activities.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
                aria-label={`Прибрати «${activity}»`}
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-card hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <label htmlFor="activity-draft" className="sr-only">
          Нове заняття
        </label>
        <div className="flex-1">
          <TextInput
            id="activity-draft"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
            }}
            placeholder="Наприклад: розкажи про свою кімнату"
            autoComplete="off"
          />
        </div>
        <Button
          variant="secondary"
          onClick={add}
          className="h-12 shrink-0 py-0 text-base"
        >
          <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Додати
        </Button>
      </div>
    </div>
  );
};

type SectionPickerProps = {
  sections: UnitSection[];
  selectedId: string | null;
  onSelect: (section: UnitSection | null) => void;
};

/** Which part of the unit this lesson is: the whole unit or one of its lessons 1.1, 1.2… */
const SectionPicker = ({
  sections,
  selectedId,
  onSelect,
}: SectionPickerProps) => (
  <fieldset>
    <legend className="mb-2 text-sm font-bold text-ink">
      Тема уроку з юніту
    </legend>
    <div className="flex flex-col gap-1.5">
      {[null, ...sections].map((section) => {
        const checked = (section?.id ?? null) === selectedId;
        return (
          <label
            key={section?.id ?? "whole"}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-[14px] border-2 px-3 py-2 text-sm has-focus-visible:shadow-focus",
              checked
                ? "border-brand-600 bg-brand-50"
                : "border-line bg-surface-card hover:border-line-strong",
            )}
          >
            <input
              type="radio"
              name="unit-section"
              checked={checked}
              onChange={() => onSelect(section)}
              className="sr-only"
            />
            <span className="w-9 shrink-0 font-bold text-ink tabular-nums">
              {section?.code ?? "★"}
            </span>
            <span className="min-w-0 flex-1 font-bold text-ink">
              {section ? section.title || "Без назви" : "Увесь юніт"}
            </span>
            {section?.grammar && <Badge tone="lime">{section.grammar}</Badge>}
            {checked && (
              <Check
                aria-hidden="true"
                className="size-4 text-brand-600"
                strokeWidth={3}
              />
            )}
          </label>
        );
      })}
    </div>
  </fieldset>
);

/** The look of the class slides. Themes that are not drawn yet are shown as coming soon. */
const PresentationThemePicker = ({
  value,
  onChange,
}: {
  value: PresentationTheme;
  onChange: (theme: PresentationTheme) => void;
}) => (
  <fieldset className="mb-6">
    <legend className="mb-2 font-bold text-ink">Тема презентації</legend>
    <div className="flex flex-wrap gap-3">
      {PRESENTATION_THEMES.map((theme) => (
        <label
          key={theme.id}
          className={cn(
            "flex items-center gap-3 rounded-[18px] border-2 px-4 py-3 font-bold",
            !theme.ready && "cursor-not-allowed opacity-50",
            theme.ready &&
              "cursor-pointer has-checked:border-brand-600 has-checked:bg-brand-50",
            theme.ready &&
              value !== theme.id &&
              "border-line-strong hover:bg-surface-muted",
          )}
        >
          <input
            type="radio"
            name="presentation-theme"
            value={theme.id}
            checked={value === theme.id}
            disabled={!theme.ready}
            onChange={() => onChange(theme.id)}
            className="sr-only"
          />
          <span aria-hidden="true" className="text-2xl">
            {theme.emoji}
          </span>
          {theme.title}
          {!theme.ready && (
            <span className="text-sm font-normal text-ink-muted">скоро</span>
          )}
        </label>
      ))}
    </div>
  </fieldset>
);
