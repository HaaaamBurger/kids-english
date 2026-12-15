"use client";

import {
  Backpack,
  BookOpen,
  CalendarDays,
  Camera,
  ArrowDown,
  ArrowUp,
  Check,
  Gamepad2,
  GripVertical,
  Shuffle,
  Languages,
  ListChecks,
  MessageSquareText,
  Plus,
  X,
  Presentation,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { GamePreview } from "@/components/game-preview";
import { PageHeader } from "@/components/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckMark } from "@/components/ui/check-mark";
import { Field, Select, TextArea, TextInput } from "@/components/ui/field";
import { bookTitle, findBook } from "@/lib/catalog/books";
import { findReadyLesson, READY_LESSONS } from "@/lib/catalog/ready-lessons";
import {
  findGrammarTopic,
  GRAMMAR_TOPICS,
  grammarTopicsIn,
  hasPracticeItems,
} from "@/lib/grammar-bank";
import type { LessonDraft } from "@/lib/lesson-draft-schema";
import {
  practiceFromDraft,
  practiceFromText,
  practiceToText,
  type PracticeText,
} from "@/lib/lesson-practice";
import {
  GAME_CATEGORIES,
  GAMES,
  PLAYABLE_GAME_IDS,
  type Game,
  type GameCategory,
  type GameId,
} from "@/lib/catalog/games";
import { cn } from "@/lib/cn";
import { formatShortDay, nextLessonDates, todayIso } from "@/lib/schedule";
import {
  addLesson,
  updateLesson,
  useIsClient,
  useTeacherState,
  type GameDifficulty,
  type GameSettings,
  type Group,
  type Lesson,
  type LessonKind,
  type LessonOrigin,
  type Material,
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
import { LessonOriginBadge } from "@/components/lesson-origin-badge";
import { GrammarPracticeEditor } from "./grammar-practice-editor";
import { WordPhotosPanel } from "./word-photos-panel";
import { WordGroupsEditor } from "./word-groups-editor";
import { TopicWordsPicker } from "./topic-words-picker";
import { VideoQuizEditor } from "./video-quiz-editor";
import { WorksheetsPicker } from "./worksheets-picker";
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
  playsWords,
  termKey,
} from "@/lib/word-groups";

const OWN_TOPIC = "own-topic";
const MIN_WORDS = 4;
const NOTE_MAX_LENGTH = 200;
const LESSON_DATE_CHOICES = 3;
const DEFAULT_HOMEWORK_DAYS = 3;

const DEFAULT_GAME_SETTINGS: GameSettings = { rounds: 10, difficulty: "group" };
const DEFAULT_SECONDS_PER_ANSWER = 10;
const ROUND_OPTIONS = [5, 10, 15, 20];
const SECONDS_OPTIONS = [5, 10, 15, 20];
const DIFFICULTY_OPTIONS: { value: GameDifficulty; label: string }[] = [
  { value: "easier", label: "Легше за ціль" },
  { value: "group", label: "Як ціль групи" },
  { value: "harder", label: "Складніше" },
];

const defaultSettingsFor = (game: Game): GameSettings =>
  game.timed
    ? { ...DEFAULT_GAME_SETTINGS, secondsPerAnswer: DEFAULT_SECONDS_PER_ANSWER }
    : DEFAULT_GAME_SETTINGS;

const CATEGORY_TONES: Record<GameCategory, BadgeTone> = {
  words: "brand",
  sentences: "lime",
  reading: "pink",
  listening: "sky",
  video: "peach",
  movement: "mint",
};

const KIND_OPTIONS: {
  value: LessonKind;
  title: string;
  description: string;
  icon: LucideIcon;
  iconTone: string;
}[] = [
  {
    value: "lesson",
    title: "Урок",
    description: "Граємо разом на занятті. Доступні ігри з живим режимом.",
    icon: Presentation,
    iconTone: "bg-brand-100 text-brand-700",
  },
  {
    value: "homework",
    title: "Домашнє",
    description: "Діти грають самі вдома. Відповіді прийдуть у «Вхідні».",
    icon: Backpack,
    iconTone: "bg-lime-200 text-lime-700",
  },
];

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
  dueDate?: string;
};

const ERROR_FOCUS_TARGETS: Record<keyof FormErrors, string> = {
  lessonDate: "lesson-date",
  topic: "own-topic",
  words: "words",
  games: "games-first",
  video: "video-quiz-url",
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
      initialKind={initialKind}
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
  initialKind: LessonKind;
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
];

const isLiveOnly = (id: GameId) =>
  GAMES.find((game) => game.id === id)?.liveOnly ?? false;

const LessonFormBody = ({
  group,
  source,
  editing = false,
  initialKind,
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

  const [kind, setKind] = useState<LessonKind>(initialKind);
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
            (initialKind !== "homework" || !isLiveOnly(id)),
        )
      : [],
  );
  const [gameSettings, setGameSettings] = useState<
    Partial<Record<GameId, GameSettings>>
  >(source?.gameSettings ?? {});
  const [video, setVideo] = useState<LessonVideo>(
    () => source?.video ?? { url: "", tasks: [] },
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
    source?.slides?.theme ?? "christmas",
  );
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
  const titleLabel = kind === "homework" ? "Назва домашнього" : "Назва уроку";
  const pickedVocab = (unitContent?.vocabulary ?? [])
    .filter((item) => vocabIds.includes(item.id))
    .map((item) => lineOf(item.term, item.translation));
  const pickedPhrases = (unitContent?.phrases ?? [])
    .filter((item) => phraseIds.includes(item.id))
    .map((item) => lineOf(item.english, item.ukrainian));
  const words = isOwnTopic
    ? parseWords(wordsText)
    : [...pickedVocab, ...pickedPhrases, ...parseWords(wordsText)];
  // Topics a game can play: those that have at least 2 of the lesson's words.
  const presentTerms = new Set(words.map((line) => termKey(termOf(line))));
  const topicOptions = wordGroups
    .map((item) => ({
      id: item.id,
      title: item.title.trim() || "Тема",
      count: item.terms.filter((term) => presentTerms.has(termKey(term))).length,
    }))
    .filter((item) => item.count >= 2);
  /** "Додати слова з тем": new words go to the form's own words, and all of them into that topic. */
  const addTopicWords = (title: string, picked: LessonWord[]) => {
    const fresh = picked
      .filter((word) => !presentTerms.has(termKey(word.term)))
      .map((word) => lineOf(word.term, word.translation));
    if (fresh.length > 0) {
      setWordsText((prev) => [prev.trim(), ...fresh].filter(Boolean).join("\n"));
    }
    setWordGroups((prev) =>
      addToWordGroup(
        prev,
        title,
        picked.map((word) => word.term),
      ),
    );
    clearError("words");
  };
  const isHomework = kind === "homework";
  const isGameSelectable = (game: Game) =>
    !game.comingLater && !(isHomework && game.liveOnly);
  const firstSelectableGameId = GAMES.find(isGameSelectable)?.id;

  const clearError = (key: keyof FormErrors) => {
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const changeKind = (next: LessonKind) => {
    setKind(next);
    if (next === "homework") {
      setGameIds((prev) => prev.filter((id) => !isLiveOnly(id)));
    }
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
  const applyDraft = (draft: LessonDraft) => {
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
    if (isOwnTopic && !ownTopic.trim() && grammarTitle) setOwnTopic(grammarTitle);
    const practice = practiceFromDraft(draft, grammarTitle || topic);
    setPracticeText(practiceToText(practice));
    setPracticeExamples(practice.examples ?? []);

    const suggested = draft.gameIds.filter(
      (id) =>
        PLAYABLE_GAME_IDS.includes(id) && !(isHomework && isLiveOnly(id)),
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
    const needsWords = gameIds.some((id) => id !== "video-quiz");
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
    if (gameIds.length === 0 && worksheets.length === 0)
      nextErrors.games = "Оберіть хоча б одну гру або додайте воркшіт";
    else if (
      gameIds.includes("write-sentence") &&
      grammarTopicsIn(grammarTitles.join(" · ")).length === 0 &&
      (grammarPractice?.order.length ?? 0) === 0 &&
      !words.some((line) => termOf(line).split(/\s+/).length >= 3)
    ) {
      nextErrors.games =
        "Для «Напиши речення» оберіть граматику з системи або додайте до слів хоча б одне речення";
    } else if (
      gameIds.some((id) => GRAMMAR_GAME_IDS.includes(id)) &&
      !hasGrammarSentences
    ) {
      nextErrors.games =
        "Для ігор з граматикою оберіть тему в «Граматика з системи» або додайте речення уроку (крок 2)";
    }
    setErrors(nextErrors);

    const firstError = (
      Object.keys(ERROR_FOCUS_TARGETS) as (keyof FormErrors)[]
    ).find((key) => nextErrors[key]);
    if (firstError) {
      document.getElementById(ERROR_FOCUS_TARGETS[firstError])?.focus();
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
      note: note.trim() || undefined,
      writtenTask: isHomework ? writtenTask.trim() || undefined : undefined,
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
            end: video.end && video.end > (video.start ?? 0) ? video.end : undefined,
            tasks: video.tasks.filter(isCompleteTask).map(cleanTask),
          }
        : undefined,
      worksheets: worksheets.length > 0 ? worksheets : undefined,
      slides: isHomework ? source?.slides : { ...source?.slides, theme: presentationTheme },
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
  const readyId = !editing && source?.id.startsWith("ready-") ? source.id.slice("ready-".length) : undefined;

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
            ? "Зміни діти побачать одразу. Результати, які вже є, залишаться."
            : readyId
              ? `Тут ви робите власну копію «${source?.topic}» для групи «${group.name}»: можна змінити слова, ігри й вигляд презентації. Після збереження урок з’явиться в групі, звідти його й показують класу. Хочете просто показати урок як є? Натисніть «Показати на уроці».`
              : source
                ? `Тема, слова й ігри взяті з «${source.topic}». Перевірте й збережіть.`
                : "Три кроки: що це, про що, у що граємо."
        }
        back={{ href: `/teacher/groups/${group.id}`, label: group.name }}
        actions={
          readyId && (
            <ButtonLink href={`/present/ready/${readyId}?group=${group.id}`}>
              <Presentation aria-hidden="true" className="size-5" strokeWidth={2.5} />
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
        <Card>
          <StepHeader step={1} title="Що створюємо" />
          <fieldset>
            <legend className="sr-only">Тип заняття</legend>
            <div className="grid grid-cols-2 gap-4">
              {KIND_OPTIONS.map((option) => (
                <ChoiceCard
                  key={option.value}
                  name="kind"
                  checked={kind === option.value}
                  onChange={() => changeKind(option.value)}
                  icon={option.icon}
                  iconTone={option.iconTone}
                  title={option.title}
                  description={option.description}
                />
              ))}
            </div>
          </fieldset>

          {!isHomework && (
            <div className="mt-6 flex flex-wrap items-end gap-4 rounded-[20px] bg-brand-50 p-5">
              <fieldset>
                <legend className="mb-2 text-sm font-bold text-ink">
                  Коли урок
                </legend>
                <div className="flex flex-wrap gap-2">
                  {[...new Set([todayIso(), ...upcomingLessonDates])].map(
                    (date) => (
                      <button
                        key={date}
                        type="button"
                        aria-pressed={lessonDate === date}
                        onClick={() => {
                          setLessonDate(date);
                          clearError("lessonDate");
                        }}
                        className="rounded-full border-2 border-brand-200 bg-surface-card px-4 py-2.5 font-bold text-ink transition-[transform,background-color] hover:bg-brand-100 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97] aria-pressed:border-brand-600 aria-pressed:bg-brand-600 aria-pressed:text-white"
                      >
                        {date === todayIso()
                          ? "Сьогодні"
                          : formatShortDay(date)}
                      </button>
                    ),
                  )}
                </div>
                {upcomingLessonDates.length === 0 && (
                  <p className="mt-2 text-xs text-ink-muted">
                    Додайте розклад у налаштуваннях групи, і тут з’являться дні
                    занять.
                  </p>
                )}
              </fieldset>
              <div className="w-60">
                <Field
                  label="Або дата"
                  htmlFor="lesson-date"
                  error={errors.lessonDate}
                >
                  <TextInput
                    id="lesson-date"
                    type="date"
                    icon={CalendarDays}
                    value={lessonDate}
                    onChange={(event) => {
                      setLessonDate(event.target.value);
                      clearError("lessonDate");
                    }}
                    aria-invalid={Boolean(errors.lessonDate)}
                    aria-describedby={
                      errors.lessonDate ? "lesson-date-error" : undefined
                    }
                    className="bg-surface-card"
                  />
                </Field>
              </div>
            </div>
          )}

          {isHomework && (
            <div className="mt-6 flex flex-wrap items-end gap-4 rounded-[20px] bg-lime-100 p-5">
              <fieldset>
                <legend className="mb-2 text-sm font-bold text-ink">
                  Коли здати
                </legend>
                <div className="flex gap-2">
                  {DUE_PRESETS.map((preset) => {
                    const value = dateInDays(preset.days);
                    return (
                      <button
                        key={preset.days}
                        type="button"
                        aria-pressed={dueDate === value}
                        onClick={() => {
                          setDueDate(value);
                          clearError("dueDate");
                        }}
                        className="rounded-full border-2 border-lime-300 bg-surface-card px-4 py-2.5 font-bold text-ink transition-[transform,background-color] hover:bg-lime-200 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97] aria-pressed:border-lime-700 aria-pressed:bg-lime-300"
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div className="w-60">
                <Field
                  label="Або дата"
                  htmlFor="due-date"
                  error={errors.dueDate}
                >
                  <TextInput
                    id="due-date"
                    type="date"
                    icon={CalendarDays}
                    value={dueDate}
                    min={toDateInputValue(new Date())}
                    onChange={(event) => {
                      setDueDate(event.target.value);
                      clearError("dueDate");
                    }}
                    aria-invalid={Boolean(errors.dueDate)}
                    aria-describedby={
                      errors.dueDate ? "due-date-error" : undefined
                    }
                    className="bg-surface-card"
                  />
                </Field>
              </div>
            </div>
          )}
        </Card>

        <Card>
          <StepHeader
            step={2}
            title="Тема і слова"
            hint={`Підручник групи: ${bookTitle(group.bookId, group.customBookTitle, ownBooks)}`}
          />
          {!source && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-ink">Готовий урок:</span>
              {READY_LESSONS.map((ready) => (
                <Link
                  key={ready.id}
                  href={`?ready=${ready.id}&kind=${kind}`}
                  className="rounded-full border-2 border-sky-300 bg-sky-50 px-4 py-1.5 text-sm font-bold text-ink hover:bg-sky-100 focus-visible:outline-none focus-visible:shadow-focus"
                >
                  {ready.title}
                </Link>
              ))}
            </div>
          )}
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
            <div className="-mt-3 mb-6 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
              <LessonOriginBadge lesson={{ origin }} />
              <span>Так урок буде позначено у списку уроків.</span>
              <button
                type="button"
                onClick={() => setOrigin("teacher")}
                className="font-bold text-ink-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:shadow-focus"
              >
                Я все переписала: позначити як авторський
              </button>
            </div>
          )}
          <div className="grid grid-cols-2 gap-6">
            <div className="flex flex-col gap-5">
              <Field label="Юніт" htmlFor="unit">
                <Select
                  id="unit"
                  icon={BookOpen}
                  value={selectedUnitId}
                  onChange={(event) => {
                    const next = event.target.value;
                    const content = unitContents[next];
                    setUnitId(next);
                    setSectionId(null);
                    setWordGroups(unitWordGroups(content));
                    setUnitMaterialIds(
                      (content?.materials ?? []).map((material) => material.id),
                    );
                    // A new unit starts with everything it holds selected; the teacher's own words stay.
                    setVocabIds(
                      (content?.vocabulary ?? []).map((item) => item.id),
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
              </Field>
              {!isOwnTopic && (
                <UnitSummary unitId={selectedUnitId} content={unitContent} />
              )}
              {!isOwnTopic && (unitContent?.sections?.length ?? 0) > 0 && (
                <SectionPicker
                  sections={unitContent?.sections ?? []}
                  selectedId={sectionId}
                  onSelect={(next) => {
                    setSectionId(next?.id ?? null);
                    setWordGroups(next ? [] : unitWordGroups(unitContent));
                    const vocabulary = unitContent?.vocabulary ?? [];
                    const terms = new Set(
                      (next?.words ?? []).map((term) => term.toLowerCase()),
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
              {!isOwnTopic && (
                <Field
                  label={titleLabel}
                  htmlFor="own-topic"
                  hint={
                    customTitle === null
                      ? "Як у книзі. Можна написати свою назву: так урок побачать на картці й діти."
                      : `Своя назва. Як у книзі: «${autoTitle}».`
                  }
                  error={errors.topic}
                >
                  <TextInput
                    id="own-topic"
                    icon={Sparkles}
                    value={customTitle ?? autoTitle}
                    maxLength={120}
                    onChange={(event) => {
                      setCustomTitle(event.target.value);
                      clearError("topic");
                    }}
                    aria-invalid={Boolean(errors.topic)}
                    aria-describedby={
                      errors.topic ? "own-topic-error" : "own-topic-hint"
                    }
                    autoComplete="off"
                  />
                </Field>
              )}
              {!isOwnTopic && customTitle !== null && (
                <button
                  type="button"
                  onClick={() => setCustomTitle(null)}
                  className="-mt-3 self-start text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
                >
                  Повернути назву з книги
                </button>
              )}
              {isOwnTopic && (
                <Field
                  label={titleLabel}
                  htmlFor="own-topic"
                  hint="Наприклад: Food, My house, Транспорт і професії"
                  error={errors.topic}
                >
                  <TextInput
                    id="own-topic"
                    icon={Sparkles}
                    value={ownTopic}
                    maxLength={120}
                    onChange={(event) => {
                      setOwnTopic(event.target.value);
                      clearError("topic");
                    }}
                    aria-invalid={Boolean(errors.topic)}
                    aria-describedby={
                      errors.topic ? "own-topic-error" : "own-topic-hint"
                    }
                    autoComplete="off"
                  />
                </Field>
              )}
              <Field
                label="Завдання для дітей (необов’язково)"
                htmlFor="note"
                hint={`Діти побачать це перед іграми. ${note.length} / ${NOTE_MAX_LENGTH}`}
              >
                <TextArea
                  id="note"
                  icon={MessageSquareText}
                  value={note}
                  maxLength={NOTE_MAX_LENGTH}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Повтори слова про дім і пройди лаву без падінь!"
                  className="min-h-24"
                  aria-describedby="note-hint"
                />
              </Field>
              {isHomework && (
                <Field
                  label="Письмове завдання з фото (необов’язково)"
                  htmlFor="written-task"
                  hint="Діти виконають у зошиті, сфотографують і надішлють вам. Ви переглянете у «Вхідних» і напишете відгук."
                >
                  <TextArea
                    id="written-task"
                    icon={Camera}
                    value={writtenTask}
                    maxLength={NOTE_MAX_LENGTH}
                    onChange={(event) => setWrittenTask(event.target.value)}
                    placeholder="Workbook, с. 12, вправи 1–3"
                    className="min-h-20"
                    aria-describedby="written-task-hint"
                  />
                </Field>
              )}
            </div>
            <div className="flex flex-col gap-4">
              {!isOwnTopic && unitContent && (
                <UnitContentPicker
                  content={unitContent}
                  vocabIds={vocabIds}
                  onVocabChange={(ids) => {
                    setVocabIds(ids);
                    clearError("words");
                  }}
                  phraseIds={phraseIds}
                  onPhrasesChange={(ids) => {
                    setPhraseIds(ids);
                    clearError("words");
                  }}
                  grammarTitles={grammarTitles}
                  onGrammarChange={setGrammarTitles}
                />
              )}
              <Field
                label={
                  isOwnTopic || !unitContent
                    ? "Слова й фрази"
                    : "Свої слова (необов’язково)"
                }
                htmlFor="words"
                hint="По одному в рядку, можна з перекладом: kitchen — кухня"
                error={errors.words}
              >
                <TextArea
                  id="words"
                  icon={Languages}
                  value={wordsText}
                  onChange={(event) => {
                    setWordsText(event.target.value);
                    clearError("words");
                  }}
                  placeholder={
                    "kitchen — кухня\nbedroom — спальня\nThere is a sofa in the living room."
                  }
                  className={
                    isOwnTopic || !unitContent ? "min-h-56" : "min-h-24"
                  }
                  aria-invalid={Boolean(errors.words)}
                  aria-describedby={errors.words ? "words-error" : "words-hint"}
                />
              </Field>
              <SystemGrammarPicker
                selected={grammarTitles}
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
                <Button
                  variant="secondary"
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
                  className="self-start"
                >
                  <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
                  Свої речення для граматичних ігор
                </Button>
              )}
              <TopicWordsPicker
                groupId={group.id}
                excludeLessonId={editing ? source?.id : undefined}
                presentKeys={presentTerms}
                onAdd={addTopicWords}
              />
              <WordGroupsEditor
                words={words}
                groups={wordGroups}
                onChange={setWordGroups}
                sections={isOwnTopic ? [] : (unitContent?.sections ?? [])}
                minWords={MIN_WORDS}
              />
              <WordPhotosPanel terms={words.map(termOf)} />
            </div>
          </div>
        </Card>

        <Card>
          <div className="mb-5 flex items-start justify-between gap-4">
            <StepHeader
              step={3}
              title="У що граємо"
              hint="Прев'ю показують ідею гри. Справжні ігри будуть у стилі блокового світу."
            />
            <Badge tone="brand">Обрано: {gameIds.length}</Badge>
          </div>
          {errors.games && (
            <p
              id="games-error"
              role="alert"
              className="mb-4 text-sm font-semibold text-ink-danger"
            >
              {errors.games}
            </p>
          )}
          <div className="flex flex-col gap-7">
            {GAME_CATEGORIES.map((category) => (
              <fieldset
                key={category.id}
                aria-describedby={errors.games ? "games-error" : undefined}
              >
                <legend className="mb-3">
                  <Badge tone={CATEGORY_TONES[category.id]}>
                    {category.title}
                  </Badge>
                </legend>
                <div className="grid grid-cols-3 gap-4">
                  {GAMES.filter((game) => game.category === category.id).map(
                    (game) => (
                      <GameOption
                        key={game.id}
                        inputId={
                          game.id === firstSelectableGameId
                            ? "games-first"
                            : undefined
                        }
                        game={game}
                        checked={gameIds.includes(game.id)}
                        disabled={!isGameSelectable(game)}
                        disabledReason={
                          game.comingLater ? "Скоро" : "Лише на живому уроці"
                        }
                        onToggle={() => toggleGame(game.id)}
                        settings={
                          gameSettings[game.id] ?? defaultSettingsFor(game)
                        }
                        onSettingsChange={(patch) =>
                          updateGameSettings(game, patch)
                        }
                        topics={topicOptions}
                      />
                    ),
                  )}
                </div>
              </fieldset>
            ))}
          </div>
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
          <LessonPlan gameIds={gameIds} onChange={setGameIds} />
        </Card>

        <Card>
          <StepHeader
            step={4}
            title="Матеріали й інші заняття"
            hint="Необов’язково. Посилання на Miro, відео, пісні, а також що робите крім ігор."
          />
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
              <p className="mb-2 text-sm font-bold text-ink">
                Додати посилання для цього уроку
              </p>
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
          <Card>
            <StepHeader
              step={5}
              title="Сценарій уроку"
              hint="Необов’язково. Етапи йдуть по черзі в «Показати на уроці»: кожен — свій екран."
            />
            <PresentationThemePicker value={presentationTheme} onChange={setPresentationTheme} />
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

        <SummaryBar
          kind={kind}
          topic={topic}
          wordCount={words.length}
          gameCount={gameIds.length}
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

type StepHeaderProps = { step: number; title: string; hint?: string };

const StepHeader = ({ step, title, hint }: StepHeaderProps) => (
  <header className="mb-5 flex items-start gap-3">
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-600 font-display text-base font-bold text-white"
    >
      {step}
    </span>
    <div>
      <h2 className="font-display text-xl font-bold text-ink">
        <span className="sr-only">Крок {step}: </span>
        {title}
      </h2>
      {hint && <p className="mt-1 text-sm text-ink-muted">{hint}</p>}
    </div>
  </header>
);

type ChoiceCardProps = {
  name: string;
  checked: boolean;
  onChange: () => void;
  icon: LucideIcon;
  iconTone: string;
  title: string;
  description: string;
};

const ChoiceCard = ({
  name,
  checked,
  onChange,
  icon: Icon,
  iconTone,
  title,
  description,
}: ChoiceCardProps) => (
  <label className="relative flex cursor-pointer items-start gap-4 rounded-[20px] border-2 border-line p-5 transition-[transform,border-color,background-color] hover:border-line-strong active:scale-[0.99] has-checked:border-brand-500 has-checked:bg-brand-50 has-focus-visible:shadow-focus">
    <input
      type="radio"
      name={name}
      checked={checked}
      onChange={onChange}
      className="sr-only"
    />
    <span
      className={cn(
        "flex size-14 shrink-0 items-center justify-center rounded-2xl",
        iconTone,
      )}
    >
      <Icon aria-hidden="true" className="size-7" strokeWidth={2.25} />
    </span>
    <span className="flex flex-col gap-1 pr-8">
      <span className="font-display text-lg font-bold text-ink">{title}</span>
      <span className="text-sm text-ink-muted">{description}</span>
    </span>
    <CheckMark checked={checked} className="absolute top-4 right-4" />
  </label>
);

type GameOptionProps = {
  inputId?: string;
  game: Game;
  checked: boolean;
  disabled: boolean;
  disabledReason: string;
  onToggle: () => void;
  settings: GameSettings;
  onSettingsChange: (patch: Partial<GameSettings>) => void;
  topics: TopicOption[];
};

/** A word topic of the lesson as the game's "Слова" dropdown shows it. */
type TopicOption = { id: string; title: string; count: number };

const GameOption = ({
  inputId,
  game,
  checked,
  disabled,
  disabledReason,
  onToggle,
  settings,
  onSettingsChange,
  topics,
}: GameOptionProps) => (
  <div
    className={cn(
      "flex h-full flex-col rounded-[20px] border-2 transition-[border-color,background-color]",
      disabled
        ? "border-line bg-surface-disabled"
        : "border-line hover:border-line-strong has-checked:border-brand-500 has-checked:bg-brand-50",
    )}
  >
    <label
      className={cn(
        "flex flex-1 flex-col gap-3 rounded-[18px] p-3 transition-transform",
        disabled
          ? "cursor-not-allowed"
          : "cursor-pointer active:scale-[0.99] has-focus-visible:shadow-focus",
      )}
    >
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onToggle}
        className="sr-only"
      />
      <GamePreview id={game.id} category={game.category} muted={disabled} />
      <div className="flex items-start justify-between gap-2 px-1">
        <span className="flex flex-col gap-1">
          <span
            className={cn(
              "font-display font-bold",
              disabled ? "text-ink-muted" : "text-ink",
            )}
          >
            {game.title}
          </span>
          <span className="text-sm text-ink-muted">{game.description}</span>
        </span>
        {!disabled && <CheckMark checked={checked} />}
      </div>
      {(disabled || game.hasLiveMode) && (
        <span className="mt-auto flex flex-wrap gap-1 px-1">
          {disabled ? (
            <Badge>{disabledReason}</Badge>
          ) : (
            <Badge tone="sky">Є режим живого уроку</Badge>
          )}
        </span>
      )}
    </label>
    {checked && !disabled && (
      <GameSettingsFields
        game={game}
        settings={settings}
        onChange={onSettingsChange}
        topics={topics}
      />
    )}
  </div>
);

type GameSettingsFieldsProps = {
  game: Game;
  settings: GameSettings;
  onChange: (patch: Partial<GameSettings>) => void;
  topics: TopicOption[];
};

/** Lives outside the card's <label> so using a dropdown never toggles the game off. */
const GameSettingsFields = ({
  game,
  settings,
  onChange,
  topics,
}: GameSettingsFieldsProps) => (
  <div className="grid grid-cols-2 gap-2 border-t-2 border-brand-100 px-3 pt-3 pb-3">
    {topics.length > 0 && playsWords(game) && (
      <div className="col-span-2">
        <SmallSelect
          id={`${game.id}-words`}
          label="Слова"
          value={
            topics.some((topic) => topic.id === settings.wordGroupId)
              ? (settings.wordGroupId ?? "")
              : ""
          }
          onChange={(value) => onChange({ wordGroupId: value || undefined })}
          options={[
            { value: "", label: "Усі слова уроку" },
            ...topics.map((topic) => ({
              value: topic.id,
              label: `${topic.title} (${topic.count})`,
            })),
          ]}
        />
      </div>
    )}
    <SmallSelect
      id={`${game.id}-rounds`}
      label="Раундів"
      value={String(settings.rounds)}
      onChange={(value) => onChange({ rounds: Number(value) })}
      options={ROUND_OPTIONS.map((count) => ({
        value: String(count),
        label: String(count),
      }))}
    />
    {game.timed ? (
      <SmallSelect
        id={`${game.id}-seconds`}
        label="Час на відповідь"
        value={String(settings.secondsPerAnswer ?? DEFAULT_SECONDS_PER_ANSWER)}
        onChange={(value) => onChange({ secondsPerAnswer: Number(value) })}
        options={SECONDS_OPTIONS.map((seconds) => ({
          value: String(seconds),
          label: `${seconds} с`,
        }))}
      />
    ) : (
      <SmallSelect
        id={`${game.id}-difficulty`}
        label="Складність"
        value={settings.difficulty}
        onChange={(value) => onChange({ difficulty: value as GameDifficulty })}
        options={DIFFICULTY_OPTIONS}
      />
    )}
    {game.timed && (
      <div className="col-span-2">
        <SmallSelect
          id={`${game.id}-difficulty`}
          label="Складність"
          value={settings.difficulty}
          onChange={(value) =>
            onChange({ difficulty: value as GameDifficulty })
          }
          options={DIFFICULTY_OPTIONS}
        />
      </div>
    )}
  </div>
);

type SmallSelectProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
};

const SmallSelect = ({
  id,
  label,
  value,
  onChange,
  options,
}: SmallSelectProps) => (
  <div className="flex flex-col gap-1">
    <label htmlFor={id} className="px-1 text-xs font-bold text-ink-muted">
      {label}
    </label>
    <Select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="bg-surface-card py-2 text-sm"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  </div>
);

type SummaryBarProps = {
  kind: LessonKind;
  topic: string;
  wordCount: number;
  gameCount: number;
  submitLabel: string;
};

const SummaryBar = ({
  kind,
  topic,
  wordCount,
  gameCount,
  submitLabel,
}: SummaryBarProps) => (
  <div className="sticky bottom-4 z-10 flex items-center justify-between gap-4 rounded-full border-2 border-brand-200 bg-surface-card py-2.5 pr-2.5 pl-6">
    <ul
      className="flex min-w-0 items-center gap-5 text-sm font-bold text-ink"
      aria-label="Підсумок"
    >
      <SummaryItem icon={kind === "homework" ? Backpack : Presentation}>
        {kind === "homework" ? "Домашнє" : "Урок"}
      </SummaryItem>
      <SummaryItem icon={BookOpen}>{topic || "Без теми"}</SummaryItem>
      <SummaryItem icon={Languages}>
        {wordCount} {pluralWords(wordCount)}
      </SummaryItem>
      <SummaryItem icon={Gamepad2}>
        {gameCount} {pluralGames(gameCount)}
      </SummaryItem>
    </ul>
    <Button type="submit" className="shrink-0">
      {submitLabel}
    </Button>
  </div>
);

const SummaryItem = ({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) => (
  <li className="flex min-w-0 items-center gap-2">
    <Icon
      aria-hidden="true"
      className="size-4 shrink-0 text-brand-600"
      strokeWidth={2.5}
    />
    <span className="truncate">{children}</span>
  </li>
);

type UnitSummaryProps = { unitId: string; content?: UnitContent };

/** The chosen unit at a glance, or a nudge to fill it when it's empty. */
const UnitSummary = ({ unitId, content }: UnitSummaryProps) => {
  const empty =
    !content ||
    (content.vocabulary.length === 0 &&
      unitGrammars(content).length === 0 &&
      !content.phrases?.length);
  if (empty) {
    return (
      <div className="rounded-[20px] border-2 border-dashed border-line-control p-4 text-sm text-ink-muted">
        <p className="font-bold text-ink">Цей юніт ще порожній</p>
        <p className="mt-1">
          Впишіть слова праворуч або заповніть юніт один раз, і наступні уроки з
          нього збиратимуться самі.{" "}
          <Link
            href={`/teacher/units/${unitId}`}
            target="_blank"
            className="font-bold text-ink-brand underline-offset-4 hover:underline"
          >
            Заповнити юніт
            <span className="sr-only"> (відкриється в новій вкладці)</span>
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-[20px] bg-brand-50 px-4 py-3">
      <p className="font-bold text-ink">{content?.topic || "Юніт"}</p>
      <Link
        href={`/teacher/units/${unitId}`}
        target="_blank"
        className="text-sm font-bold text-ink-brand underline-offset-4 hover:underline"
      >
        Редагувати юніт
        <span className="sr-only"> (відкриється в новій вкладці)</span>
      </Link>
    </div>
  );
};

type UnitContentPickerProps = {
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

  return (
    <div className="flex flex-col gap-4 rounded-[20px] bg-surface-muted p-4">
      <p className="text-sm font-bold text-ink">Що беремо з юніту</p>

      {content.vocabulary.length > 0 && (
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
                          · {ids.filter((id) => vocabIds.includes(id)).length}{" "}
                          / {ids.length}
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
                          onClick={() => onVocabChange(toggle(vocabIds, item.id))}
                        >
                          {item.emoji && <span aria-hidden="true">{item.emoji}</span>}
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

      {phrases.length > 0 && (
        <PickerGroup
          title="Фрази"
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

      {grammars.length > 0 && (
        <PickerGroup
          title="Граматика"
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
            placeholder="Пісня Head, shoulders, knees and toes · Розкажи про свою кімнату"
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

type SystemGrammarPickerProps = {
  selected: string[];
  onChange: (titles: string[]) => void;
};

/** Grammar the system has its own exercises for; works with or without a filled unit. */
const SystemGrammarPicker = ({
  selected,
  onChange,
}: SystemGrammarPickerProps) => {
  const known = new Set(
    grammarTopicsIn(selected.join(" · ")).map((topic) => topic.id),
  );
  return (
    <div className="rounded-[20px] bg-lime-100 p-4">
      <PickerGroup
        title="Граматика з системи"
        selected={known.size}
        total={GRAMMAR_TOPICS.length}
      >
        {GRAMMAR_TOPICS.map((topic) => {
          const pressed = known.has(topic.id);
          return (
            <PickerChip
              key={topic.id}
              pressed={pressed}
              onClick={() =>
                onChange(
                  pressed
                    ? selected.filter(
                        (title) => grammarTopicsIn(title)[0]?.id !== topic.id,
                      )
                    : [...selected, topic.title],
                )
              }
            >
              {topic.title}
            </PickerChip>
          );
        })}
      </PickerGroup>
      <p className="mt-2 text-xs text-ink-muted">
        Для ігор «Обери форму», «Збери речення» й «Знайди помилку»: вправи
        система дає сама.
      </p>
    </div>
  );
};

/** Grammar and sentence games; the rest practise words. Used to alternate them in the plan. */
const isSentenceGame = (id: GameId) =>
  GAMES.find((game) => game.id === id)?.category === "sentences";

/**
 * Words and grammar take turns, so children don't do four word games in a row.
 * Flashcards stay first: the words are learned before they are practised.
 */
export const interleaveGames = (ids: GameId[]): GameId[] => {
  const cards = ids.filter((id) => id === "flashcards");
  const wordGames = ids.filter(
    (id) => id !== "flashcards" && !isSentenceGame(id),
  );
  const sentenceGames = ids.filter((id) => isSentenceGame(id));
  const mixed: GameId[] = [];
  for (
    let index = 0;
    index < Math.max(wordGames.length, sentenceGames.length);
    index += 1
  ) {
    const word = wordGames[index];
    const sentence = sentenceGames[index];
    if (word) mixed.push(word);
    if (sentence) mixed.push(sentence);
  }
  return [...cards, ...mixed];
};

const moveItem = (ids: GameId[], from: number, to: number) => {
  const next = [...ids];
  const [item] = next.splice(from, 1);
  if (item) next.splice(to, 0, item);
  return next;
};

type LessonPlanProps = { gameIds: GameId[]; onChange: (ids: GameId[]) => void };

/** The order children play in: numbered, movable, with one click to alternate words and grammar. */
const LessonPlan = ({ gameIds, onChange }: LessonPlanProps) => {
  // Dragging starts only from the handle, so selecting text in a row still works.
  const [armed, setArmed] = useState<number | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  if (gameIds.length === 0) return null;
  const endDrag = () => {
    setArmed(null);
    setDragFrom(null);
    setDropAt(null);
  };
  const interleaved = interleaveGames(gameIds);
  const alreadyMixed = interleaved.join() === gameIds.join();

  return (
    <section
      aria-labelledby="lesson-plan-heading"
      className="mt-7 rounded-[20px] bg-surface-muted p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3
            id="lesson-plan-heading"
            className="font-display text-lg font-bold text-ink"
          >
            План уроку
          </h3>
          <p className="text-sm text-ink-muted">
            Діти пройдуть ігри саме в такому порядку. Перетягніть за ⠿ зліва або
            переставте стрілками.
          </p>
        </div>
        <Button
          variant="secondary"
          className="px-4 py-2 text-sm"
          disabled={alreadyMixed}
          onClick={() => onChange(interleaved)}
        >
          <Shuffle aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Чергувати слова й граматику
        </Button>
      </div>
      <ol className="flex flex-col gap-2">
        {gameIds.map((id, index) => {
          const game = GAMES.find((item) => item.id === id);
          const grammar = isSentenceGame(id);
          return (
            <li
              key={id}
              draggable={armed === index}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                setDragFrom(index);
              }}
              onDragOver={(event) => {
                if (dragFrom === null) return;
                event.preventDefault();
                if (dropAt !== index) setDropAt(index);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragFrom !== null && dragFrom !== index) {
                  onChange(moveItem(gameIds, dragFrom, index));
                }
                endDrag();
              }}
              onDragEnd={endDrag}
              className={cn(
                "flex items-center gap-3 rounded-[14px] border-2 bg-surface-card py-2 pr-3 pl-1 transition-[opacity,border-color]",
                dragFrom === index && "opacity-40",
                dropAt === index && dragFrom !== index
                  ? "border-brand-500 border-dashed"
                  : "border-line",
              )}
            >
              <span
                aria-hidden="true"
                title="Перетягніть, щоб змінити порядок"
                onPointerDown={() => setArmed(index)}
                onPointerUp={() => setArmed(null)}
                className="flex h-9 w-7 shrink-0 cursor-grab items-center justify-center rounded-lg text-ink-subtle hover:bg-surface-muted hover:text-ink active:cursor-grabbing"
              >
                <GripVertical className="size-5" strokeWidth={2.5} />
              </span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-600 font-display font-bold text-white tabular-nums">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 font-bold text-ink">
                {game?.title ?? id}
              </span>
              <Badge
                tone={id === "flashcards" ? "sky" : grammar ? "lime" : "brand"}
              >
                {id === "flashcards"
                  ? "Вчимо слова"
                  : grammar
                    ? "Граматика й речення"
                    : "Слова"}
              </Badge>
              <button
                type="button"
                onClick={() => onChange(moveItem(gameIds, index, index - 1))}
                disabled={index === 0}
                aria-label={`Вище: ${game?.title ?? id}`}
                className="flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-30"
              >
                <ArrowUp
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2.5}
                />
              </button>
              <button
                type="button"
                onClick={() => onChange(moveItem(gameIds, index, index + 1))}
                disabled={index === gameIds.length - 1}
                aria-label={`Нижче: ${game?.title ?? id}`}
                className="flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus disabled:opacity-30"
              >
                <ArrowDown
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2.5}
                />
              </button>
              <button
                type="button"
                onClick={() => onChange(gameIds.filter((item) => item !== id))}
                aria-label={`Прибрати з плану: ${game?.title ?? id}`}
                className="flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-pink-100 hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
              >
                <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

/** The look of the class slides. Only the Christmas deck is ready; the others are shown as coming soon. */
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
            theme.ready && "cursor-pointer has-checked:border-brand-600 has-checked:bg-brand-50",
            theme.ready && value !== theme.id && "border-line-strong hover:bg-surface-muted",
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
          {!theme.ready && <span className="text-sm font-normal text-ink-muted">скоро</span>}
        </label>
      ))}
    </div>
  </fieldset>
);
