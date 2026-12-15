"use client";

import {
  ArrowUpDown,
  Backpack,
  BookOpen,
  Check,
  CheckSquare,
  Ellipsis,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  ImageIcon,
  Merge,
  LoaderCircle,
  Pencil,
  Plus,
  Presentation,
  Search,
  Trash2,
  Undo2,
  Volume2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";
import { PageHeader } from "@/components/page-header";
import { Button as UiButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select, TextInput } from "@/components/ui/field";
import { Toast } from "@/components/ui/toast";
import { WordPhoto, WordPhotoButton } from "@/components/word-photo";
import { findBook, type Unit } from "@/lib/catalog/books";
import { cn } from "@/lib/cn";
import {
  addFolder,
  deleteFolder,
  dictionaryWordCount,
  editWord,
  groupDictionary,
  mergeFolders,
  MIN_LESSON_WORDS,
  moveWords,
  pullNewWords,
  removeWords,
  renameFolder,
  restoreWords,
  sameNameFolders,
  setFolderForKids,
  setFolderUnit,
  storeDictionaryPick,
  type DictionaryDraft,
} from "@/lib/group-dictionary";
import { findOwnTranslation } from "@/lib/own-translation";
import { plural } from "@/lib/plural";
import { speakEnglish } from "@/lib/speak";
import { teacherAuthHeaders } from "@/lib/teacher-auth-headers";
import {
  TranslateWordSchema,
  type TranslateWordRequest,
} from "@/lib/translate-word-schema";
import {
  isPartOfSpeech,
  PARTS_OF_SPEECH,
  saveDictionary,
  syncGroupTopics,
  useIsClient,
  useTeacherState,
  type DictionaryFolder,
  type DictionaryWord,
  type Group,
  type LessonKind,
  type PartOfSpeech,
} from "@/lib/teacher-store";
import { termKey } from "@/lib/word-groups";
import { wordImageKey } from "@/lib/word-image";

const pluralWords = (count: number) => plural(count, "слово", "слова", "слів");
const pluralFolders = (count: number) =>
  plural(count, "папка", "папки", "папок");

/**
 * Each folder gets its own bright but soft colour, in turn, so neighbours differ: a slightly deeper back wall and a
 * light front pocket on its tile. The word cards inside keep a soft tint of the same colour.
 */
const FOLDER_TONES = [
  { back: "bg-sky-300", front: "bg-sky-200", soft: "bg-sky-100" },
  { back: "bg-fuchsia-300", front: "bg-fuchsia-200", soft: "bg-fuchsia-100" },
  { back: "bg-lime-300", front: "bg-lime-200", soft: "bg-lime-100" },
  { back: "bg-brand-300", front: "bg-brand-200", soft: "bg-brand-100" },
  { back: "bg-orange-300", front: "bg-orange-200", soft: "bg-peach-100" },
] as const;
type FolderTone = (typeof FOLDER_TONES)[number];

/** A folder keeps its colour everywhere: on its tile and on its word cards. */
export const folderTone = (
  folders: DictionaryFolder[],
  folder: DictionaryFolder,
): FolderTone =>
  FOLDER_TONES[folders.indexOf(folder) % FOLDER_TONES.length] ??
  FOLDER_TONES[0];

/** Words per page in a folder: 10 rows of 2 on a wide screen. */
const WORDS_PER_PAGE = 20;

/** Folders of no unit of the book: the teacher's own topics, named as she likes. */
const NO_UNIT_TITLE = "Мої теми";
const NO_UNIT_OPTION = "Моя тема";

/** How the folder tiles are ordered inside each section. New folders are added at the end, so the stored order is the date of creation. */
const FOLDER_SORTS = {
  newest: "Спочатку нові",
  oldest: "Спочатку старі",
  az: "За алфавітом А–Я",
} as const;
type FolderSort = keyof typeof FOLDER_SORTS;
const FOLDER_SORT_KEY = "kids-english.dictionary-sort";

const isFolderSort = (value: string | null): value is FolderSort =>
  value !== null && Object.hasOwn(FOLDER_SORTS, value);

const readFolderSort = (): FolderSort => {
  try {
    const stored = window.localStorage.getItem(FOLDER_SORT_KEY);
    return isFolderSort(stored) ? stored : "oldest";
  } catch {
    return "oldest";
  }
};

const sortFolders = (folders: DictionaryFolder[], sort: FolderSort) => {
  if (sort === "newest") return [...folders].reverse();
  if (sort === "az")
    return [...folders].sort((a, b) =>
      a.title.localeCompare(b.title, "en", { sensitivity: "base" }),
    );
  return folders;
};

/** A slim 2px focus ring: the app's usual one is too heavy around the small word cards. */
const SMALL_FOCUS =
  "focus-visible:shadow-none focus-visible:ring-2 focus-visible:ring-brand-600";

const Button = ({ className, ...props }: ComponentProps<typeof UiButton>) => (
  <UiButton className={cn(className, SMALL_FOCUS)} {...props} />
);

/** In the folder picker: «Задати вчити» lime (acts at once), «Створити урок» violet (opens the lesson builder). */
const KIND_BUTTON = {
  homework: "border-0 bg-lime-300 text-ink hover:bg-lime-200",
  lesson: "border-0 bg-brand-100 text-brand-800 hover:bg-brand-200",
};

/** The units of the group's book: Get started, Unit 1, Unit 2… */
const useBookUnits = (group: Group): Unit[] => {
  const { books } = useTeacherState();
  return findBook(group.bookId, books)?.units ?? [];
};

/**
 * «Словник» of a group: folders of words shown as tiles under their unit of the book
 * (Get started, Unit 1…); a folder opens on its own page with every word as a card with its
 * photo, a button to hear it, and «Вибрати» to pick words for a lesson, homework, a move or deleting.
 * Only the teacher sees this page.
 */
export const DictionaryView = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const state = useTeacherState();
  const isClient = useIsClient();
  const group = state.groups.find((item) => item.id === groupId);

  if (!isClient) return null;
  if (!group) {
    return (
      <PageHeader
        title="Групу не знайдено"
        back={{ href: "/teacher/groups", label: "Групи" }}
      />
    );
  }
  return <DictionaryBody group={group} />;
};

/** What «Скасувати» in the message does: bring deleted words back, or undo a move. */
type ToastUndo =
  | { kind: "restore"; terms: string[] }
  | { kind: "snapshot"; dictionary: DictionaryDraft; folderId: string };

const DictionaryBody = ({ group }: { group: Group }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const state = useTeacherState();
  const { dictionary, saved } = groupDictionary(state, group);
  const foldersJson = JSON.stringify(dictionary.folders);
  // Children see the same folders in «Мій словник», so keep their copy in step.
  useEffect(() => {
    syncGroupTopics(group.id, JSON.parse(foldersJson));
  }, [group.id, foldersJson]);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  /** A message at the bottom; with `undo` it has «Скасувати»: bring deleted words back, or put moved words where they were. */
  const [toast, setToast] = useState<{
    key: number;
    message: string;
    undo?: ToastUndo;
  }>({ key: 0, message: "" });
  const basePath = `/teacher/groups/${group.id}/dictionary`;
  const openFolder = dictionary.folders.find(
    (folder) => folder.id === searchParams.get("folder"),
  );

  const notify = (message: string, undo?: ToastUndo) =>
    setToast((prev) => ({ key: prev.key + 1, message, undo }));
  const save = (next: DictionaryDraft) => saveDictionary(group.id, next);
  /** Deletes the words and offers to bring them back right away. */
  const remove = (next: DictionaryDraft, terms: string[], message: string) => {
    save(next);
    notify(message, terms.length > 0 ? { kind: "restore", terms } : undefined);
  };
  const restore = (terms: string[]) => {
    save(restoreWords(dictionary, terms));
    notify(
      terms.length === 1
        ? `«${terms[0]}» повернуто в папку`
        : `Повернуто ${terms.length} ${pluralWords(terms.length)}`,
    );
  };
  const stopSelecting = () => {
    setSelecting(false);
    setPicked([]);
  };
  const undo = (action: ToastUndo | undefined) => {
    if (!action) return;
    if (action.kind === "restore") {
      restore(action.terms);
      return;
    }
    save(action.dictionary);
    open(action.folderId);
    notify("Перенесення скасовано: слова повернулись у свою папку");
  };
  const open = (folderId: string | null) => {
    stopSelecting();
    router.push(
      folderId
        ? `${basePath}?folder=${encodeURIComponent(folderId)}`
        : basePath,
    );
    window.scrollTo({ top: 0 });
  };

  const allKeys = new Set(
    dictionary.folders.flatMap((folder) =>
      folder.words.map((word) => termKey(word.term)),
    ),
  );
  const pickedKeys = new Set(picked.filter((key) => allKeys.has(key)));
  const pickedFolders = dictionary.folders
    .map((folder) => ({
      title: folder.title,
      words: folder.words.filter((word) => pickedKeys.has(termKey(word.term))),
    }))
    .filter((folder) => folder.words.length > 0);

  const togglePicked = (keys: string[], on: boolean) =>
    setPicked((prev) =>
      on
        ? [...new Set([...prev, ...keys])]
        : prev.filter((key) => !keys.includes(key)),
    );

  // Words of new lessons and units come into the saved dictionary on their own (deleted ones stay out).
  const fresh = saved ? pullNewWords(dictionary, { ...state, group }) : null;
  const freshJson =
    fresh && fresh.added > 0 ? JSON.stringify(fresh.dictionary) : null;
  useEffect(() => {
    if (freshJson) saveDictionary(group.id, JSON.parse(freshJson));
  }, [group.id, freshJson]);

  const createFolder = () => {
    const { dictionary: next, folderId } = addFolder(dictionary, "New folder");
    save(next);
    open(folderId);
  };

  const startLesson = (
    kind: LessonKind,
    folders: { title: string; words: DictionaryWord[] }[] = pickedFolders,
  ) => {
    storeDictionaryPick({ groupId: group.id, folders });
    router.push(
      `/teacher/groups/${group.id}/lessons/new?kind=${kind}&dictionary=1`,
    );
  };

  return (
    // Lots of small cards here: the page dims the background ribbons (see BackgroundDecor).
    <div data-calm-background="">
      {openFolder ? (
        <FolderPage
          key={openFolder.id}
          group={group}
          folder={openFolder}
          tone={folderTone(dictionary.folders, openFolder)}
          dictionary={dictionary}
          selecting={selecting}
          pickedKeys={pickedKeys}
          onSelect={() => setSelecting(true)}
          onPick={togglePicked}
          onSave={save}
          onRemove={remove}
          onOpen={open}
          onNotify={notify}
          selectionBar={
            <SelectionBar
              count={pickedKeys.size}
              allPicked={
                openFolder.words.length > 0 &&
                openFolder.words.every((word) =>
                  pickedKeys.has(termKey(word.term)),
                )
              }
              onPickAll={(on) =>
                togglePicked(
                  openFolder.words.map((word) => termKey(word.term)),
                  on,
                )
              }
              folders={dictionary.folders}
              onMove={(targetId) => {
                const words = pickedFolders.flatMap((folder) => folder.words);
                const before = dictionary;
                if (targetId === "new") {
                  const { dictionary: next, folderId } = addFolder(
                    dictionary,
                    "New folder",
                    words,
                  );
                  save(next);
                  open(folderId);
                } else {
                  save(moveWords(dictionary, words, targetId));
                  open(targetId);
                }
                notify(
                  `Перенесено ${words.length} ${pluralWords(words.length)}`,
                  {
                    kind: "snapshot",
                    dictionary: before,
                    folderId: openFolder.id,
                  },
                );
              }}
              onClose={stopSelecting}
              onLesson={startLesson}
            />
          }
        />
      ) : (
        <FolderOverview
          group={group}
          dictionary={dictionary}
          onCreate={createFolder}
          onLesson={(kind, folders) => startLesson(kind, folders)}
          onAssign={(folderIds, on) => {
            save(
              folderIds.reduce(
                (next, folderId) => setFolderForKids(next, folderId, on),
                dictionary,
              ),
            );
            notify(
              !on
                ? "Скасовано: папки більше немає в словнику дітей"
                : folderIds.length === 1
                  ? "Задано вчити: папка вже в словнику кожної дитини"
                  : `Задано вчити: ${folderIds.length} ${pluralFolders(folderIds.length)} уже в словнику дітей`,
            );
          }}
          onSetUnit={(folderId, unitId, sectionTitle) => {
            save(setFolderUnit(dictionary, folderId, unitId));
            notify(`Папку перенесено в розділ «${sectionTitle}»`);
          }}
          onMerge={(folderIds) => {
            const [targetId] = folderIds;
            if (!targetId || folderIds.length < 2) return;
            const before = dictionary;
            save(mergeFolders(dictionary, folderIds));
            open(targetId);
            notify(
              `Зібрано ${folderIds.length} ${pluralFolders(folderIds.length)} в одну`,
              { kind: "snapshot", dictionary: before, folderId: targetId },
            );
          }}
          onDeleteFolders={(folderIds) => {
            const gone = dictionary.folders.filter((folder) =>
              folderIds.includes(folder.id),
            );
            remove(
              folderIds.reduce(deleteFolder, dictionary),
              gone.flatMap((folder) => folder.words.map((word) => word.term)),
              gone.length === 1
                ? "Папку видалено"
                : `Видалено ${gone.length} ${pluralFolders(gone.length)}`,
            );
          }}
          folderHref={(folderId) =>
            `${basePath}?folder=${encodeURIComponent(folderId)}`
          }
        />
      )}

      {toast.key > 0 &&
        (toast.undo ? (
          <UndoToast
            key={toast.key}
            message={toast.message}
            onUndo={() => undo(toast.undo)}
          />
        ) : (
          <Toast key={toast.key} message={toast.message} />
        ))}
    </div>
  );
};

type FolderOverviewProps = {
  group: Group;
  dictionary: DictionaryDraft;
  onCreate: () => void;
  onDeleteFolders: (folderIds: string[]) => void;
  /** «Зібрати в одну»: every word goes into the first folder, the others are dropped. */
  onMerge: (folderIds: string[]) => void;
  /** Puts the folder under a unit of the book, or under «Мої теми» (undefined). */
  onSetUnit: (
    folderId: string,
    unitId: string | undefined,
    sectionTitle: string,
  ) => void;
  /** «Задати вчити» or «Створити урок» with every word of the picked folders. */
  onLesson: (kind: LessonKind, folders: DictionaryFolder[]) => void;
  /** «Задати вчити» (on) or cancel it (off): the folders go straight into every child's «Мій словник». */
  onAssign: (folderIds: string[], on: boolean) => void;
  folderHref: (folderId: string) => string;
};

/** The folders as tiles, under their unit of the book; folders of no unit come last. */
const FolderOverview = ({
  group,
  dictionary,
  onCreate,
  onDeleteFolders,
  onMerge,
  onSetUnit,
  onLesson,
  onAssign,
  folderHref,
}: FolderOverviewProps) => {
  const total = dictionaryWordCount(dictionary);
  const units = useBookUnits(group);
  const folderCount = dictionary.folders.length;
  const [sort, setSort] = useState<FolderSort>(readFolderSort);
  const changeSort = (next: FolderSort) => {
    setSort(next);
    try {
      window.localStorage.setItem(FOLDER_SORT_KEY, next);
    } catch {
      // Without storage the order still changes, it just isn't remembered.
    }
  };
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  /** A folder is found by its name or by any of its words or translations. */
  const matches = (folder: DictionaryFolder) =>
    !needle ||
    folder.title.toLowerCase().includes(needle) ||
    folder.words.some(
      (word) =>
        word.term.toLowerCase().includes(needle) ||
        word.translation.toLowerCase().includes(needle),
    );
  const pickedFolders = dictionary.folders.filter((folder) =>
    picked.includes(folder.id),
  );
  const twins = sameNameFolders(dictionary);
  const pickedWordCount = pickedFolders.reduce(
    (sum, folder) => sum + folder.words.length,
    0,
  );
  const allPicked = pickedFolders.length === folderCount;
  const stopSelecting = () => {
    setSelecting(false);
    setPicked([]);
    setConfirmDelete(false);
  };
  const sections = [
    ...units.map((unit) => ({
      id: unit.id,
      title: unit.title,
      folders: dictionary.folders.filter((folder) => folder.unitId === unit.id),
    })),
    {
      id: "no-unit",
      title: NO_UNIT_TITLE,
      folders: dictionary.folders.filter(
        (folder) => !units.some((unit) => unit.id === folder.unitId),
      ),
    },
  ]
    .map((section) => ({
      ...section,
      folders: sortFolders(section.folders.filter(matches), sort),
    }))
    .filter((section) => section.folders.length > 0);

  return (
    <>
      <header className="mb-6">
        <Link
          href={`/teacher/groups/${group.id}`}
          className="mb-3 inline-block text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          ← {group.name}
        </Link>
        {/* «Нова папка» sits on the title's line; on a narrow window it wraps under it. */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h1 className="font-display text-4xl font-bold text-ink text-balance">
            Словник
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={onCreate} className="h-10 px-4 py-0 text-base">
              <FolderPlus
                aria-hidden="true"
                className="size-4"
                strokeWidth={2.5}
              />
              Нова папка
            </Button>
          </div>
        </div>
        {folderCount > 0 && (
          <p className="mt-1 text-base font-semibold text-ink-muted tabular-nums">
            {folderCount} {pluralFolders(folderCount)} · {total}{" "}
            {pluralWords(total)}
          </p>
        )}
      </header>

      {folderCount === 0 ? (
        <Card className="flex flex-col items-start gap-3">
          <h2 className="font-display text-xl font-bold text-ink">
            Словник поки порожній
          </h2>
          <p className="text-ink-muted">
            Слова з’являться тут самі, коли ви заповните юніт у «Моїх книгах»
            або створите урок зі словами. Можна й одразу зробити свою папку.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={onCreate} className="px-4 py-2 text-base">
              <FolderPlus
                aria-hidden="true"
                className="size-5"
                strokeWidth={2.25}
              />
              Нова папка
            </Button>
            <Link
              href="/teacher/books"
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            >
              <BookOpen
                aria-hidden="true"
                className="size-5"
                strokeWidth={2.25}
              />
              Мої книги
            </Link>
          </div>
        </Card>
      ) : (
        <div className="@container flex flex-col gap-8">
          {selecting ? (
            <section
              aria-label="Вибрані папки"
              className="sticky top-3 z-20 flex flex-col gap-2 rounded-[20px] border-2 border-brand-300 bg-surface-card p-1.5 shadow-lg"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setPicked(
                      allPicked ? [] : dictionary.folders.map((f) => f.id),
                    )
                  }
                  className={cn(PILL, "h-9 border-0 bg-surface-muted px-3")}
                >
                  <CheckSquare
                    aria-hidden="true"
                    className="size-4"
                    strokeWidth={2.25}
                  />
                  {allPicked ? "Зняти всі" : "Вибрати всі"}
                </button>
                <p
                  className="text-sm font-bold text-ink tabular-nums"
                  aria-live="polite"
                >
                  Вибрано: {pickedFolders.length}{" "}
                  {pluralFolders(pickedFolders.length)} · {pickedWordCount}{" "}
                  {pluralWords(pickedWordCount)}
                </p>
                <div className="ml-auto flex flex-wrap items-center gap-1.5">
                  {pickedWordCount > 0 && (
                    <Button
                      onClick={() => {
                        onAssign(
                          pickedFolders.map((folder) => folder.id),
                          true,
                        );
                        stopSelecting();
                      }}
                      title="Папки одразу з’являться в «Моєму словнику» кожної дитини"
                      className={cn(
                        "h-9 px-3 py-0 text-sm",
                        KIND_BUTTON.homework,
                      )}
                    >
                      <Backpack
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={2.25}
                      />
                      Задати вчити
                    </Button>
                  )}
                  {pickedWordCount >= MIN_LESSON_WORDS && (
                    <Button
                      onClick={() => onLesson("lesson", pickedFolders)}
                      title="Граєте разом на занятті"
                      className={cn(
                        "h-9 px-3 py-0 text-sm",
                        KIND_BUTTON.lesson,
                      )}
                    >
                      <Presentation
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={2.25}
                      />
                      Створити урок
                    </Button>
                  )}
                  {pickedFolders.length > 1 && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        // The first folder she ticked keeps its name and gets all the words.
                        onMerge(
                          picked.filter((id) =>
                            pickedFolders.some((folder) => folder.id === id),
                          ),
                        );
                        stopSelecting();
                      }}
                      title="Усі слова вибраних папок опиняться в першій вибраній папці"
                      className="h-9 px-3 py-0 text-sm"
                    >
                      <Merge
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={2.25}
                      />
                      Зібрати в одну
                    </Button>
                  )}
                  <Button
                    disabled={pickedFolders.length === 0}
                    onClick={() => setConfirmDelete(true)}
                    className="h-9 bg-ink-danger px-3 py-0 text-sm hover:bg-ink-danger/90"
                  >
                    <Trash2
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={2.25}
                    />
                    Видалити
                  </Button>
                </div>
                <IconButton
                  label="Закрити вибір"
                  icon={X}
                  onClick={stopSelecting}
                  className="size-9"
                />
              </div>
              {confirmDelete && pickedFolders.length > 0 && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center gap-3 rounded-[14px] bg-surface-muted px-3 py-2"
                >
                  <p className="min-w-0 flex-1 text-sm font-semibold text-ink">
                    Видалити {pickedFolders.length}{" "}
                    {pluralFolders(pickedFolders.length)} разом із{" "}
                    {pickedWordCount} {pluralWords(pickedWordCount)}? Уроки, де
                    ці слова вже є, не зміняться.
                  </p>
                  <Button
                    className="h-9 bg-ink-danger px-3 py-0 text-sm hover:bg-ink-danger/90"
                    onClick={() => {
                      onDeleteFolders(pickedFolders.map((folder) => folder.id));
                      stopSelecting();
                    }}
                  >
                    Так, видалити
                  </Button>
                  <Button
                    variant="secondary"
                    className="h-9 px-3 py-0 text-sm"
                    onClick={() => setConfirmDelete(false)}
                  >
                    Ні
                  </Button>
                </div>
              )}
            </section>
          ) : (
            <div className="flex flex-wrap items-center gap-1">
              <div className="relative w-full max-w-md">
                <label htmlFor="folder-search" className="sr-only">
                  Пошук папки або слова
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted"
                  strokeWidth={2.5}
                />
                <input
                  id="folder-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Пошук папки або слова"
                  className="h-11 w-full rounded-full border-2 border-line bg-surface-card pr-4 pl-10 text-sm font-semibold text-ink placeholder:font-medium placeholder:text-ink-subtle focus:border-brand-500 focus:outline-none"
                />
              </div>
              {folderCount > 1 && (
                <div className="relative ml-auto">
                  <label htmlFor="folder-sort" className="sr-only">
                    Порядок папок
                  </label>
                  <ArrowUpDown
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-ink-muted"
                    strokeWidth={2.25}
                  />
                  {/* Just a quiet line of text with ⌄: the order is a view setting, not an action. */}
                  <Select
                    id="folder-sort"
                    value={sort}
                    onChange={(event) => {
                      if (isFolderSort(event.target.value))
                        changeSort(event.target.value);
                    }}
                    className="flex h-10 w-auto items-center rounded-full border-0 bg-transparent py-0 pr-10 pl-9 leading-none text-sm font-bold text-ink-muted hover:bg-surface-card hover:text-ink focus:bg-transparent focus:shadow-none focus-visible:ring-2 focus-visible:ring-brand-600"
                  >
                    {Object.entries(FOLDER_SORTS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </div>
          )}
          {!selecting && twins.length > 0 && (
            <ul
              aria-label="Папки з однаковою назвою"
              className="flex flex-col gap-2"
            >
              {twins.map((twin) => (
                <li
                  key={twin.folderIds.join()}
                  className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[20px] border-2 border-brand-200 bg-brand-50 py-2 pr-2 pl-4"
                >
                  <p className="min-w-0 flex-1 text-sm font-semibold text-ink">
                    Є {twin.folderIds.length}{" "}
                    {pluralFolders(twin.folderIds.length)} «
                    <span lang="en">{twin.title}</span>» · {twin.words}{" "}
                    {pluralWords(twin.words)}
                  </p>
                  <Button
                    onClick={() => onMerge(twin.folderIds)}
                    className="h-9 px-3 py-0 text-sm"
                  >
                    <Merge
                      aria-hidden="true"
                      className="size-4"
                      strokeWidth={2.25}
                    />
                    Зібрати в одну папку
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {sections.length === 0 && (
            <p className="rounded-card border-2 border-dashed border-line-strong px-4 py-10 text-center font-semibold text-ink-muted">
              Нічого не знайдено за «{query.trim()}».
            </p>
          )}
          {sections.map((section) => {
            const words = section.folders.reduce(
              (sum, folder) => sum + folder.words.length,
              0,
            );
            return (
              <section key={section.id} aria-labelledby={`unit-${section.id}`}>
                <h2
                  id={`unit-${section.id}`}
                  className="mb-3 flex items-baseline gap-2 font-display text-2xl font-bold text-ink"
                >
                  <span lang={section.id === "no-unit" ? undefined : "en"}>
                    {section.title}
                  </span>
                  <span className="font-sans text-xs font-medium text-ink-subtle tabular-nums">
                    {section.folders.length}{" "}
                    {pluralFolders(section.folders.length)} · {words}{" "}
                    {pluralWords(words)}
                  </span>
                </h2>
                <ul className="grid grid-cols-2 gap-5 @xl:grid-cols-3 @3xl:grid-cols-4 @5xl:grid-cols-5">
                  {section.folders.map((folder) => (
                    <FolderTile
                      key={folder.id}
                      folder={folder}
                      tone={folderTone(dictionary.folders, folder)}
                      href={folderHref(folder.id)}
                      selecting={selecting}
                      picked={picked.includes(folder.id)}
                      menu={
                        <FolderMenu
                          folder={folder}
                          units={units}
                          onSetUnit={(unitId, title) =>
                            onSetUnit(folder.id, unitId, title)
                          }
                          onSelect={() => {
                            setSelecting(true);
                            setPicked([folder.id]);
                          }}
                          onAssign={(on) => onAssign([folder.id], on)}
                          onDelete={() => onDeleteFolders([folder.id])}
                        />
                      }
                      onPick={(on) => {
                        setConfirmDelete(false);
                        setPicked((prev) =>
                          on
                            ? [...prev, folder.id]
                            : prev.filter((id) => id !== folder.id),
                        );
                      }}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
};

/** «Слово видалено · Скасувати»: stays while the pointer or focus is on it, then fades away. */
const UndoToast = ({
  message,
  onUndo,
}: {
  message: string;
  onUndo: () => void;
}) => {
  const [visible, setVisible] = useState(true);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held) return;
    const timer = window.setTimeout(() => setVisible(false), UNDO_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, [held]);

  return (
    <div
      role="status"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className={cn(
        "fixed bottom-24 left-1/2 z-50 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 transition-[opacity,transform,visibility] duration-300",
        visible
          ? "visible translate-y-0 opacity-100"
          : "invisible translate-y-2 opacity-0",
      )}
    >
      <p className="flex items-center gap-3 rounded-full bg-ink py-1.5 pr-1.5 pl-5 font-bold text-white">
        <span className="min-w-0">{message}</span>
        <button
          type="button"
          onClick={() => {
            setVisible(false);
            onUndo();
          }}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-4 text-sm font-bold text-white hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          <Undo2 aria-hidden="true" className="size-4" strokeWidth={2.5} />
          Скасувати
        </button>
      </p>
    </div>
  );
};

const UNDO_VISIBLE_MS = 8000;

type FolderTileProps = {
  folder: DictionaryFolder;
  tone: FolderTone;
  href: string;
  selecting: boolean;
  picked: boolean;
  onPick: (on: boolean) => void;
  /** «⋯» in the tile's corner: pick, assign, delete. */
  menu: ReactNode;
};

/** How many words peek out on the sheet inside the folder. */
const PEEK_WORDS = 4;

/**
 * A folder drawn as a real one: a back wall, two sheets sticking out of it (the top one shows
 * the first words), and a front pocket with a tab that holds the title and the count.
 * On hover the sheets slide up a little, as if the folder is being opened.
 */
export const FolderTile = ({
  folder,
  tone,
  href,
  selecting,
  picked,
  onPick,
  menu,
}: FolderTileProps) => {
  const peek = folder.words
    .slice(0, PEEK_WORDS)
    .map((word) => word.term)
    .join(", ");
  const artwork = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-x-0 top-0 bottom-8 rounded-card",
          tone.back,
        )}
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-5 top-3 h-20 -rotate-2 rounded-xl bg-white/60 transition-transform duration-200 group-hover/folder:-translate-y-1.5 motion-reduce:transition-none"
      />
      <span
        aria-hidden="true"
        lang="en"
        className="absolute inset-x-4 top-5 h-20 overflow-hidden rounded-xl border border-line bg-white px-3 pt-2.5 text-xs leading-snug text-ink-muted transition-transform duration-200 group-hover/folder:-translate-y-2.5 motion-reduce:transition-none"
      >
        {peek}
      </span>
    </>
  );
  const pocket = (
    <span
      className={cn(
        "relative mt-20 flex min-h-28 flex-col justify-between gap-3 rounded-card rounded-tl-none p-4",
        tone.front,
      )}
    >
      {/* The tab on the pocket's top left edge. */}
      <span
        aria-hidden="true"
        className={cn(
          "absolute bottom-full left-0 h-3.5 w-1/2 rounded-t-[14px]",
          tone.front,
        )}
      />
      <span
        lang="en"
        className="block font-display text-lg leading-tight font-bold text-ink text-balance"
      >
        {folder.title}
      </span>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 pr-8 text-sm font-semibold text-ink tabular-nums">
        {folder.words.length} {pluralWords(folder.words.length)}
        {folder.forKids && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs font-bold text-ink">
            <Check aria-hidden="true" className="size-3.5" strokeWidth={2.75} />
            задано вчити
          </span>
        )}
      </span>
    </span>
  );

  if (selecting) {
    return (
      <li>
        <label
          className={cn(
            FOLDER_TILE,
            "cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-brand-600",
            picked && "ring-3 ring-brand-600",
          )}
        >
          {artwork}
          {pocket}
          <input
            type="checkbox"
            checked={picked}
            onChange={(event) => onPick(event.target.checked)}
            className="absolute right-4 bottom-4 size-5 cursor-pointer accent-brand-600"
          />
        </label>
      </li>
    );
  }

  return (
    <li className="relative">
      <Link
        href={href}
        className={cn(
          FOLDER_TILE,
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
        )}
      >
        {artwork}
        {pocket}
      </Link>
      <div className="absolute right-3 bottom-3 z-10">{menu}</div>
    </li>
  );
};

/** «⋯» on a folder tile: a small menu to pick it, give it to the children, or delete it. */
const FolderMenu = ({
  folder,
  units,
  onSetUnit,
  onSelect,
  onAssign,
  onDelete,
}: {
  folder: DictionaryFolder;
  /** The book's units: the folder can be moved under any of them or under «Мої теми». */
  units: Unit[];
  onSetUnit: (unitId: string | undefined, title: string) => void;
  onSelect: () => void;
  onAssign: (on: boolean) => void;
  onDelete: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const menuId = `folder-menu-${folder.id.replace(/[^a-zA-Z0-9-]/g, "-")}`;
  const choose = (action: () => void) => {
    setOpen(false);
    action();
  };
  const item =
    "flex w-full items-center gap-2.5 rounded-[14px] px-3 py-2 text-left text-sm font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600";
  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-label={`Дії з папкою «${folder.title}»`}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(!open)}
        className={cn(
          "flex size-8 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white/80 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
          open && "bg-white/80 text-ink",
        )}
      >
        <Ellipsis aria-hidden="true" className="size-5" strokeWidth={2.5} />
      </button>
      {open && (
        <ul
          id={menuId}
          className="absolute top-full right-0 z-30 mt-1.5 flex max-h-[min(26rem,calc(100dvh-8rem))] w-56 flex-col overflow-y-auto overscroll-contain rounded-[20px] border-2 border-line-strong bg-surface-card p-1.5"
        >
          <li>
            <button
              type="button"
              className={item}
              onClick={() => choose(onSelect)}
            >
              <CheckSquare
                aria-hidden="true"
                className="size-4"
                strokeWidth={2.25}
              />
              Вибрати
            </button>
          </li>
          <li>
            <button
              type="button"
              className={item}
              onClick={() => choose(() => onAssign(!folder.forKids))}
            >
              <Backpack
                aria-hidden="true"
                className="size-4"
                strokeWidth={2.25}
              />
              {folder.forKids ? "Скасувати «Задати вчити»" : "Задати вчити"}
            </button>
          </li>
          <li>
            <button
              type="button"
              className={cn(item, "text-ink-danger hover:bg-pink-100")}
              onClick={() => choose(onDelete)}
            >
              <Trash2
                aria-hidden="true"
                className="size-4"
                strokeWidth={2.25}
              />
              Видалити папку
            </button>
          </li>
          <li
            role="presentation"
            className="mt-1 border-t-2 border-line px-3 pt-2 pb-1 text-xs font-bold text-ink-subtle"
          >
            Розділ
          </li>
          {[
            ...units.map((unit) => ({ id: unit.id, title: unit.title })),
            { id: undefined, title: NO_UNIT_TITLE },
          ].map((section) => {
            const current =
              section.id === undefined
                ? !units.some((unit) => unit.id === folder.unitId)
                : folder.unitId === section.id;
            return (
              <li key={section.id ?? "no-unit"}>
                <button
                  type="button"
                  aria-pressed={current}
                  className={cn(item, current && "text-ink-brand")}
                  onClick={() =>
                    choose(() => {
                      if (!current) onSetUnit(section.id, section.title);
                    })
                  }
                >
                  <Check
                    aria-hidden="true"
                    className={cn("size-4", !current && "invisible")}
                    strokeWidth={2.5}
                  />
                  <span lang={section.id === undefined ? undefined : "en"}>
                    {section.title}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

const FOLDER_TILE =
  "group/folder relative flex h-full flex-col justify-end rounded-card ring-offset-2 ring-offset-surface-page";

type FolderPageProps = {
  group: Group;
  folder: DictionaryFolder;
  tone: FolderTone;
  dictionary: DictionaryDraft;
  selecting: boolean;
  pickedKeys: Set<string>;
  onSelect: () => void;
  onPick: (keys: string[], on: boolean) => void;
  onSave: (next: DictionaryDraft) => void;
  onRemove: (next: DictionaryDraft, terms: string[], message: string) => void;
  onOpen: (folderId: string | null) => void;
  onNotify: (message: string) => void;
  /** What to do with the picked words; stays on top of the cards while picking. */
  selectionBar: ReactNode;
};

/** One folder: every word as its own small card with the photo, the translation and a speaker. */
const FolderPage = ({
  group,
  folder,
  tone,
  dictionary,
  selecting,
  pickedKeys,
  onSelect,
  onPick,
  onSave,
  onRemove,
  onOpen,
  onNotify,
  selectionBar,
}: FolderPageProps) => {
  const [renaming, setRenaming] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const units = useBookUnits(group);
  const unit = units.find((item) => item.id === folder.unitId);
  const [page, setPage] = useState(0);
  const pageCount = Math.max(
    1,
    Math.ceil(folder.words.length / WORDS_PER_PAGE),
  );
  // After deleting the last words of the last page, show the page before it.
  const shownPage = Math.min(page, pageCount - 1);
  const pageWords = folder.words.slice(
    shownPage * WORDS_PER_PAGE,
    (shownPage + 1) * WORDS_PER_PAGE,
  );

  const addWord = (word: DictionaryWord) => {
    const elsewhere = dictionary.folders.find(
      (item) =>
        item.id !== folder.id &&
        item.words.some((other) => termKey(other.term) === termKey(word.term)),
    );
    onSave(moveWords(dictionary, [word], folder.id));
    onNotify(
      elsewhere
        ? `«${word.term}» перенесено сюди з «${elsewhere.title}»`
        : `«${word.term}» додано`,
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => onOpen(null)}
        className="mb-3 inline-block text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        ← Усі папки
      </button>

      <header className="mb-5 flex flex-wrap items-start gap-4">
        {renaming ? (
          <RenameForm
            title={folder.title}
            onDone={(title) => {
              if (title !== null)
                onSave(renameFolder(dictionary, folder.id, title));
              setRenaming(false);
            }}
          />
        ) : (
          <div className="min-w-0 flex-1 basis-64">
            <h1
              lang="en"
              className="font-display text-4xl font-bold text-ink text-balance"
            >
              {folder.title}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-base font-semibold text-ink-muted tabular-nums">
              <span>
                {folder.words.length} {pluralWords(folder.words.length)}
              </span>
              <span aria-hidden="true">·</span>
              <span lang={unit ? "en" : undefined}>
                {unit?.title ?? NO_UNIT_OPTION}
              </span>
            </p>
          </div>
        )}
        {!renaming && (
          <div className="flex items-center gap-1">
            <IconButton
              label="Перейменувати папку"
              icon={Pencil}
              onClick={() => setRenaming(true)}
            />
            <IconButton
              label="Видалити папку"
              icon={Trash2}
              danger
              onClick={() => setConfirmDelete(true)}
            />
          </div>
        )}
      </header>

      {!selecting && folder.words.length > 0 && (
        <section
          aria-label="Дії з папкою"
          className="mb-5 flex flex-wrap items-center gap-2"
        >
          <button type="button" onClick={onSelect} className={QUIET}>
            <CheckSquare
              aria-hidden="true"
              className="size-4"
              strokeWidth={2.5}
            />
            Вибрати слова
          </button>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {folder.forKids ? (
              <span className="inline-flex h-10 items-center gap-1 rounded-full bg-lime-100 pr-1 pl-4 text-base font-bold text-lime-700 ring-2 ring-lime-300 ring-inset">
                <Check aria-hidden="true" className="size-4" strokeWidth={3} />
                Задано вчити
                <button
                  type="button"
                  onClick={() => {
                    onSave(setFolderForKids(dictionary, folder.id, false));
                    onNotify("Скасовано: папки більше немає в словнику дітей");
                  }}
                  className="ml-1 inline-flex h-7 items-center rounded-full px-2.5 text-sm font-bold text-lime-700 underline underline-offset-2 hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                >
                  скасувати
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSave(setFolderForKids(dictionary, folder.id, true));
                  onNotify("Задано вчити: папка вже в словнику кожної дитини");
                }}
                title="Папка одразу з’явиться в «Моєму словнику» кожної дитини: картки, «Вчити» і гра"
                className={cn(GHOST, ASSIGN)}
              >
                <Backpack
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2.5}
                />
                Задати вчити
              </button>
            )}
            <Button
              onClick={() => setAdding(true)}
              disabled={adding}
              className="h-10 px-4 py-0 text-base"
            >
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.75} />
              Додати слово
            </Button>
          </div>
        </section>
      )}

      <div className="flex flex-col gap-4">
        {confirmDelete && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-[16px] border-2 border-ink-danger/30 bg-surface-card px-4 py-3"
          >
            <p className="min-w-0 flex-1 font-semibold text-ink">
              Видалити папку «{folder.title}»
              {folder.words.length > 0 &&
                ` разом із ${folder.words.length} ${pluralWords(folder.words.length)}`}
              ? Уроки, де ці слова вже є, не зміняться. Слова можна буде
              повернути.
            </p>
            <Button
              className="bg-ink-danger px-4 py-2 text-base hover:bg-ink-danger/90"
              onClick={() => {
                onOpen(null);
                onRemove(
                  deleteFolder(dictionary, folder.id),
                  folder.words.map((word) => word.term),
                  "Папку видалено",
                );
              }}
            >
              Так, видалити
            </Button>
            <Button
              variant="secondary"
              className="px-4 py-2 text-base"
              onClick={() => setConfirmDelete(false)}
            >
              Ні
            </Button>
          </div>
        )}

        {adding && (
          <AddWordForm
            folderTitle={folder.title}
            onAdd={addWord}
            onClose={() => setAdding(false)}
          />
        )}

        {folder.words.length === 0 ? (
          !adding && (
            <div className="flex flex-col items-center gap-4 rounded-card border-2 border-dashed border-line-strong px-4 py-10 text-center">
              <p className="font-display text-xl font-bold text-ink">
                Папка поки порожня
              </p>
              <p className="max-w-md text-ink-muted">
                Додайте перше слово. Слова з іншої папки можна перенести сюди:
                відкрийте ту папку, «Вибрати» → «Перенести в…».
              </p>
              <Button
                onClick={() => setAdding(true)}
                className="h-11 px-5 py-0 text-base"
              >
                <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
                Додати слово
              </Button>
            </div>
          )
        ) : (
          <>
            {selecting && selectionBar}
            <div className="@container">
              <ul
                aria-label={`Слова папки «${folder.title}»`}
                className="grid grid-cols-1 items-start gap-3 @3xl:grid-cols-2"
              >
                {pageWords.map((word) => (
                  <WordCard
                    key={termKey(word.term)}
                    tone={tone}
                    word={word}
                    selecting={selecting}
                    picked={pickedKeys.has(termKey(word.term))}
                    onPick={(on) => onPick([termKey(word.term)], on)}
                    onEdit={(next) =>
                      onSave(editWord(dictionary, word.term, next))
                    }
                    onDelete={() =>
                      onRemove(
                        removeWords(dictionary, [word.term]),
                        [word.term],
                        `«${word.term}» видалено`,
                      )
                    }
                  />
                ))}
              </ul>
            </div>
            {pageCount > 1 && (
              <Pagination
                page={shownPage}
                pageCount={pageCount}
                total={folder.words.length}
                onChange={(next) => {
                  setPage(next);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            )}
          </>
        )}
      </div>
    </>
  );
};

/** «← 1 2 3 →» under the word cards when a folder has more than one page of words. */
const Pagination = ({
  page,
  pageCount,
  total,
  onChange,
}: {
  page: number;
  pageCount: number;
  total: number;
  onChange: (page: number) => void;
}) => {
  const first = page * WORDS_PER_PAGE + 1;
  const last = Math.min(total, (page + 1) * WORDS_PER_PAGE);
  const pageButton =
    "flex size-10 items-center justify-center rounded-full text-sm font-bold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <nav
      aria-label="Сторінки слів"
      className="flex flex-wrap items-center justify-center gap-1 pt-2"
    >
      <button
        type="button"
        aria-label="Попередня сторінка"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        className={cn(pageButton, "text-ink hover:bg-surface-muted")}
      >
        <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
      </button>
      {Array.from({ length: pageCount }, (_, index) => (
        <button
          key={index}
          type="button"
          aria-label={`Сторінка ${index + 1}`}
          aria-current={index === page ? "page" : undefined}
          onClick={() => onChange(index)}
          className={cn(
            pageButton,
            index === page
              ? "bg-brand-600 text-white"
              : "text-ink hover:bg-surface-muted",
          )}
        >
          {index + 1}
        </button>
      ))}
      <button
        type="button"
        aria-label="Наступна сторінка"
        disabled={page === pageCount - 1}
        onClick={() => onChange(page + 1)}
        className={cn(pageButton, "text-ink hover:bg-surface-muted")}
      >
        <ChevronRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
      </button>
      <p className="basis-full text-center text-xs font-medium text-ink-subtle tabular-nums">
        Слова {first}–{last} з {total}
      </p>
    </nav>
  );
};

/** A soft light-violet pill for what goes to the children («Задати вчити», «Створити урок»): quieter than the purple main one. */
const GHOST =
  "inline-flex h-10 items-center gap-2 rounded-full bg-brand-100 px-4 text-base font-bold text-brand-800 transition-colors hover:bg-brand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 disabled:cursor-not-allowed disabled:opacity-40";

/** Barely-there text with an icon, like the sort line: «Вибрати…» is a tool you look for, not an action. */
const QUIET =
  "inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-bold text-ink-muted transition-colors hover:bg-surface-card hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600";


/** «Задати вчити» is the app's second brand colour, bright lime: the folder goes to the children at once. */
const ASSIGN = "bg-lime-300 text-ink hover:bg-lime-200";

const PILL =
  "inline-flex items-center gap-2 rounded-full border-2 border-line-strong bg-surface-card px-4 py-1.5 text-sm font-bold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600";

type IconButtonProps = {
  label: string;
  icon: typeof Pencil;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  className?: string;
};

const IconButton = ({
  label,
  icon: Icon,
  onClick,
  disabled,
  danger,
  className,
}: IconButtonProps) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    disabled={disabled}
    onClick={onClick}
    className={cn(
      "flex size-10 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 disabled:cursor-not-allowed disabled:opacity-40",
      danger
        ? "text-ink-muted hover:bg-pink-100 hover:text-ink-danger"
        : "text-ink-muted hover:bg-surface-muted hover:text-ink",
      className,
    )}
  >
    <Icon aria-hidden="true" className="size-5" strokeWidth={2.25} />
  </button>
);

const RenameForm = ({
  title,
  onDone,
}: {
  title: string;
  onDone: (title: string | null) => void;
}) => {
  const [value, setValue] = useState(title);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onDone(value.trim() ? value : null);
  };
  return (
    <form
      onSubmit={submit}
      className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
    >
      <label htmlFor="folder-rename" className="sr-only">
        Нова назва папки (англійською)
      </label>
      <div className="min-w-0 flex-1">
        <TextInput
          id="folder-rename"
          lang="en"
          value={value}
          autoFocus
          onFocus={(event) => event.target.select()}
          maxLength={60}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") onDone(null);
          }}
        />
      </div>
      <Button type="submit" className="px-4 py-2 text-base">
        <Check aria-hidden="true" className="size-5" strokeWidth={2.5} />
        Зберегти
      </Button>
      <Button
        variant="secondary"
        className="px-4 py-2 text-base"
        onClick={() => onDone(null)}
      >
        Скасувати
      </Button>
    </form>
  );
};

type WordCardProps = {
  word: DictionaryWord;
  /** The folder's colour: the card is tinted like its folder tile. */
  tone: FolderTone;
  selecting: boolean;
  picked: boolean;
  onPick: (on: boolean) => void;
  onEdit: (word: DictionaryWord) => void;
  onDelete: () => void;
};

/** One dictionary entry: a tile in the folder's colour, like the «Новий урок» tiles on the group page. */
const ROW = "flex items-center gap-3 rounded-[20px] border-2 py-2.5 pr-3 pl-3";

/** The small photo at the start of a row; a soft patch with the add-photo icon while it is empty. */
const ROW_PHOTO = "size-12 shrink-0 rounded-xl";

/** 🔊 reads the English word aloud with the device's voice (the same one the games use). */
const ListenButton = ({ term }: { term: string }) => (
  <button
    type="button"
    onClick={() => speakEnglish(term)}
    aria-label={`Послухати «${term}»`}
    title="Послухати"
    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-card text-brand-700 transition-[transform,background-color] hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 active:scale-[0.96] motion-reduce:active:scale-100"
  >
    <Volume2 aria-hidden="true" className="size-5" strokeWidth={2.5} />
  </button>
);

/** Like a dictionary entry: «bad at  adj» in bold, the translation under it. */
const WordText = ({ word }: { word: DictionaryWord }) => (
  <span className="block min-w-0 flex-1">
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span
        lang="en"
        className="font-display text-lg leading-tight font-bold text-ink break-words"
      >
        {word.term}
      </span>
      {word.partOfSpeech && (
        <abbr
          lang="en"
          title={PARTS_OF_SPEECH[word.partOfSpeech].name}
          className="text-sm font-semibold text-ink-muted italic no-underline"
        >
          {PARTS_OF_SPEECH[word.partOfSpeech].short}
        </abbr>
      )}
    </span>
    <span className="mt-0.5 block text-sm font-semibold text-ink-muted break-words">
      {word.translation || (
        <span className="font-medium italic">без перекладу</span>
      )}
    </span>
  </span>
);

/**
 * A word as a dictionary row: a small photo (opens the photo window), the word with its part
 * of speech and translation, ✏️ and 🗑 (shown on hover or focus, always on a touch screen) and 🔊.
 * ✏️ turns the row itself into the edit fields. While picking, the whole row is a checkbox.
 */
const WordCard = ({
  word,
  tone,
  selecting,
  picked,
  onPick,
  onEdit,
  onDelete,
}: WordCardProps) => {
  const [editing, setEditing] = useState(false);
  const { wordImages } = useTeacherState();
  const image = wordImages[wordImageKey(word.term)];

  if (selecting) {
    return (
      <li>
        <label
          className={cn(
            ROW,
            "cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-brand-600 has-focus-visible:ring-offset-1",
            tone.soft,
            picked
              ? "border-brand-600"
              : "border-transparent hover:border-brand-300",
          )}
        >
          <input
            type="checkbox"
            checked={picked}
            onChange={(event) => onPick(event.target.checked)}
            className="ml-1 size-5 shrink-0 cursor-pointer accent-brand-600"
          />
          <span
            className={cn(
              ROW_PHOTO,
              "flex items-center justify-center overflow-hidden bg-surface-card text-ink-muted",
            )}
          >
            {image ? (
              <WordPhoto image={image} alt="" className="size-full" />
            ) : (
              <ImageIcon
                aria-hidden="true"
                className="size-5"
                strokeWidth={2}
              />
            )}
          </span>
          <WordText word={word} />
        </label>
      </li>
    );
  }

  if (editing) {
    return (
      <li className={cn(ROW, "items-start border-brand-300 bg-surface-card")}>
        <WordFields
          idPrefix={`edit-${termKey(word.term).replace(/[^a-z0-9]/g, "-")}`}
          initial={word}
          onSubmit={(next) => {
            onEdit(next);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className={cn(ROW, "group/word border-transparent", tone.soft)}>
      <WordPhotoButton
        term={word.term}
        className={cn(
          ROW_PHOTO,
          !image &&
            "border-0 bg-surface-card text-ink-muted hover:text-brand-700",
          SMALL_FOCUS,
        )}
      />
      <WordText word={word} />
      <span className="flex gap-0.5 opacity-0 transition-opacity group-focus-within/word:opacity-100 group-hover/word:opacity-100 pointer-coarse:opacity-100 motion-reduce:transition-none">
        <CardAction
          label={`Змінити «${word.term}»`}
          icon={Pencil}
          onClick={() => setEditing(true)}
        />
        <CardAction
          label={`Видалити «${word.term}»`}
          icon={Trash2}
          danger
          onClick={onDelete}
        />
      </span>
      <ListenButton term={word.term} />
    </li>
  );
};

/** ✏️ / 🗑 in a row: small and grey until hovered. */
const CardAction = ({
  label,
  icon: Icon,
  onClick,
  danger,
}: {
  label: string;
  icon: typeof Pencil;
  onClick: () => void;
  danger?: boolean;
}) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className={cn(
      "flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-[transform,background-color,color] hover:bg-white/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 active:scale-[0.94] motion-reduce:active:scale-100",
      danger ? "hover:text-ink-danger" : "hover:text-ink",
    )}
  >
    <Icon aria-hidden="true" className="size-4" strokeWidth={2.5} />
  </button>
);

/** Small fields inside a card: a slimmer focus ring than the app's usual one. */
const STACKED_INPUT =
  "px-3 py-1.5 focus:shadow-none focus:ring-1 focus:ring-brand-500";

type WordFieldsProps = {
  idPrefix: string;
  initial: DictionaryWord;
  onSubmit: (word: DictionaryWord) => void;
  /** «Скасувати» or Escape closes the fields without saving. */
  onCancel: () => void;
};

/**
 * Editing a word right inside its row: English and Ukrainian side by side, then the part of
 * speech and «Скасувати» / «Зберегти» on one line.
 */
const WordFields = ({
  idPrefix,
  initial,
  onSubmit,
  onCancel,
}: WordFieldsProps) => {
  const [term, setTerm] = useState(initial.term);
  const [translation, setTranslation] = useState(initial.translation);
  const [partOfSpeech, setPartOfSpeech] = useState(initial.partOfSpeech);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const clean = term.replace(/—/g, "-").trim();
    if (!clean) return;
    onSubmit({
      term: clean,
      translation: translation.replace(/—/g, "-").trim(),
      partOfSpeech,
    });
  };
  const label = "text-xs font-bold text-ink-muted";
  return (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
      }}
      className="flex min-w-0 flex-1 flex-col gap-2"
    >
      <div className="grid grid-cols-2 gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor={`${idPrefix}-term`} className={label}>
            Англійською
          </label>
          <TextInput
            id={`${idPrefix}-term`}
            lang="en"
            value={term}
            maxLength={80}
            autoFocus
            onChange={(event) => setTerm(event.target.value)}
            className={STACKED_INPUT}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <label htmlFor={`${idPrefix}-translation`} className={label}>
            Українською
          </label>
          <TextInput
            id={`${idPrefix}-translation`}
            value={translation}
            maxLength={80}
            onChange={(event) => setTranslation(event.target.value)}
            className={STACKED_INPUT}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`${idPrefix}-part`} className="sr-only">
          Частина мови
        </label>
        <div className="w-44">
          <PartOfSpeechSelect
            id={`${idPrefix}-part`}
            value={partOfSpeech}
            onChange={setPartOfSpeech}
            className={STACKED_INPUT}
          />
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="ml-auto inline-flex h-9 items-center rounded-full px-3 text-sm font-bold text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          Скасувати
        </button>
        <Button
          type="submit"
          disabled={!term.trim()}
          className="h-9 px-4 py-0 text-sm"
        >
          <Check aria-hidden="true" className="size-4" strokeWidth={2.75} />
          Зберегти
        </Button>
      </div>
    </form>
  );
};

/** n · іменник, v · дієслово…; «—» means not set. */
const PartOfSpeechSelect = ({
  id,
  value,
  onChange,
  className,
}: {
  id: string;
  value: PartOfSpeech | undefined;
  onChange: (value: PartOfSpeech | undefined) => void;
  className?: string;
}) => (
  <Select
    id={id}
    value={value ?? ""}
    onChange={(event) =>
      onChange(
        isPartOfSpeech(event.target.value) ? event.target.value : undefined,
      )
    }
    className={className}
  >
    <option value="">—</option>
    {Object.entries(PARTS_OF_SPEECH).map(([key, { short, name }]) => (
      <option key={key} value={key}>
        {short} · {name}
      </option>
    ))}
  </Select>
);

type Suggestion =
  | { status: "idle" }
  | { status: "loading"; term: string }
  | { status: "done"; term: string; translation: string }
  /** Found among the teacher's own words: no AI call. */
  | { status: "own"; term: string; translation: string; source: string }
  | { status: "error"; message: string };

/** Asks the AI for the Ukrainian translation of one word; the teacher checks it before adding. */
const suggestTranslation = async (
  word: string,
  topic: string,
): Promise<{ translation: string } | { error: string }> => {
  try {
    const response = await fetch("/api/translate-word", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await teacherAuthHeaders()),
      },
      body: JSON.stringify({ word, topic } satisfies TranslateWordRequest),
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      return {
        error:
          body && typeof body === "object" && "error" in body
            ? String(body.error)
            : `Помилка сервера (${response.status}).`,
      };
    }
    const parsed = TranslateWordSchema.safeParse(body);
    return parsed.success
      ? parsed.data
      : { error: "ШІ повернув незрозумілу відповідь. Впишіть переклад самі." };
  } catch {
    return { error: "Немає зв’язку із сервером. Впишіть переклад самі." };
  }
};

/**
 * «Додати слово»: the English word, its photo right away, and the translation the AI suggests
 * as soon as the word is typed (the teacher checks or changes it).
 */
const AddWordForm = ({
  folderTitle,
  onAdd,
  onClose,
}: {
  folderTitle: string;
  onAdd: (word: DictionaryWord) => void;
  onClose: () => void;
}) => {
  const [term, setTerm] = useState("");
  const [translation, setTranslation] = useState("");
  const [partOfSpeech, setPartOfSpeech] = useState<PartOfSpeech>();
  const [suggestion, setSuggestion] = useState<Suggestion>({ status: "idle" });
  const teacherState = useTeacherState();
  const termRef = useRef<HTMLInputElement>(null);
  const translationRef = useRef<HTMLInputElement>(null);
  /** The word in the field right now: an answer for an older word is not put in. */
  const latestTerm = useRef("");
  const cleanTerm = term.replace(/—/g, "-").trim();
  const suggested =
    (suggestion.status === "done" || suggestion.status === "own") &&
    suggestion.term === cleanTerm &&
    suggestion.translation === translation;

  /** Suggests a translation unless the teacher already wrote her own for this word. */
  const askAi = async () => {
    const word = cleanTerm;
    // A translation suggested for an earlier spelling may be replaced; one she typed may not.
    const typed =
      translation.trim() &&
      !(
        (suggestion.status === "done" || suggestion.status === "own") &&
        suggestion.translation === translation
      );
    if (!word || typed) return;
    if (
      suggestion.status !== "idle" &&
      "term" in suggestion &&
      suggestion.term === word
    )
      return;
    const own = findOwnTranslation(teacherState, word);
    if (own) {
      setSuggestion({ status: "own", term: word, ...own });
      setTranslation(own.translation);
      return;
    }
    setSuggestion({ status: "loading", term: word });
    const result = await suggestTranslation(word, folderTitle);
    if ("error" in result) {
      setSuggestion({ status: "error", message: result.error });
      return;
    }
    if (termKey(latestTerm.current) !== termKey(word)) {
      setSuggestion({ status: "idle" });
      return;
    }
    setSuggestion({
      status: "done",
      term: word,
      translation: result.translation,
    });
    // Only if she hasn't typed her own translation meanwhile.
    setTranslation((prev) => (prev.trim() ? prev : result.translation));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!cleanTerm) return;
    onAdd({
      term: cleanTerm,
      translation: translation.replace(/—/g, "-").trim(),
      partOfSpeech,
    });
    setTerm("");
    setTranslation("");
    setPartOfSpeech(undefined);
    setSuggestion({ status: "idle" });
    latestTerm.current = "";
    termRef.current?.focus();
  };

  return (
    <section
      aria-label={`Додати слово в «${folderTitle}»`}
      className="rounded-[20px] border-2 border-brand-300 bg-surface-card p-4"
    >
      <form onSubmit={submit} className="flex flex-wrap items-start gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold text-ink-muted">Фото</span>
          <WordPhotoButton
            term={cleanTerm}
            className={cn("size-20 rounded-[16px]", SMALL_FOCUS)}
          />
        </div>
        <div className="flex min-w-48 flex-1 flex-col gap-1">
          <label
            htmlFor="add-word-term"
            className="text-xs font-bold text-ink-muted"
          >
            Англійською
          </label>
          <TextInput
            id="add-word-term"
            ref={termRef}
            lang="en"
            value={term}
            maxLength={80}
            autoFocus
            onChange={(event) => {
              setTerm(event.target.value);
              latestTerm.current = event.target.value.replace(/—/g, "-").trim();
            }}
            onBlur={() => void askAi()}
            onKeyDown={(event) => {
              // Enter on the English word goes on to the translation first.
              if (event.key === "Enter" && !translation.trim()) {
                event.preventDefault();
                translationRef.current?.focus();
              }
            }}
            className="py-2"
          />
        </div>
        <div className="flex min-w-48 flex-1 flex-col gap-1">
          <label
            htmlFor="add-word-translation"
            className="text-xs font-bold text-ink-muted"
          >
            Українською
          </label>
          <TextInput
            id="add-word-translation"
            ref={translationRef}
            value={translation}
            maxLength={80}
            aria-describedby="add-word-ai"
            placeholder={
              suggestion.status === "loading"
                ? "ШІ підбирає переклад…"
                : undefined
            }
            onChange={(event) => setTranslation(event.target.value)}
            className={cn("py-2", suggested && "border-brand-300 bg-brand-50")}
          />
          <p
            id="add-word-ai"
            aria-live="polite"
            className="flex items-center gap-1.5 text-xs text-ink-muted"
          >
            {suggestion.status === "loading" ? (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="size-3.5 animate-spin"
                  strokeWidth={2.5}
                />
                ШІ підбирає переклад…
              </>
            ) : suggestion.status === "error" ? (
              <span className="font-semibold text-ink-danger">
                {suggestion.message}
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex min-w-40 flex-col gap-1">
          <label
            htmlFor="add-word-part"
            className="text-xs font-bold text-ink-muted"
          >
            Частина мови
          </label>
          <PartOfSpeechSelect
            id="add-word-part"
            value={partOfSpeech}
            onChange={setPartOfSpeech}
            className="py-2"
          />
        </div>
        <div className="flex gap-2 pt-5">
          <Button
            type="submit"
            disabled={!cleanTerm}
            className="px-4 py-2 text-base"
          >
            <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
            Додати
          </Button>
          <Button
            variant="secondary"
            className="px-4 py-2 text-base"
            onClick={onClose}
          >
            Готово
          </Button>
        </div>
      </form>
    </section>
  );
};

/** «Перенести в…»: a list of folders that opens below the button, like the app's other dropdowns. */
const MoveMenu = ({
  folders,
  onMove,
  disabled,
}: {
  folders: DictionaryFolder[];
  onMove: (targetId: string) => void;
  disabled?: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const menuId = "move-menu";
  const choose = (targetId: string) => {
    setOpen(false);
    onMove(targetId);
  };
  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      {/* Looks like the app's other dropdowns (Select in ui/field.tsx). */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className={cn(
          "relative h-9 rounded-block whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 border-2 border-line-control bg-surface-muted pr-8 pl-3 text-left text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600",
          open && "border-brand-500 bg-surface-card",
        )}
      >
        <span className="@md:hidden">Перенести</span>
        <span className="hidden @md:inline">Перенести в…</span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-subtle"
        >
          ▾
        </span>
      </button>
      {open && (
        <ul
          id={menuId}
          aria-label="Куди перенести вибрані слова"
          className="absolute top-full left-0 z-30 @3xl:right-0 @3xl:left-auto mt-1.5 flex max-h-[min(20rem,calc(100dvh-8rem))] w-64 flex-col overflow-y-auto overscroll-contain rounded-[20px] border-2 border-line-strong bg-surface-card p-1.5 [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-solid [&::-webkit-scrollbar-thumb]:border-surface-card [&::-webkit-scrollbar-thumb]:bg-line-strong [&::-webkit-scrollbar-track]:my-3"
        >
          {folders.map((folder) => (
            <li key={folder.id}>
              <button
                type="button"
                lang="en"
                onClick={() => choose(folder.id)}
                className="w-full rounded-[14px] px-3.5 py-2.5 text-left font-semibold text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                {folder.title}
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => choose("new")}
              className="w-full rounded-[14px] px-3.5 py-2.5 text-left font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
            >
              + Нова папка
            </button>
          </li>
        </ul>
      )}
    </div>
  );
};

type SelectionBarProps = {
  count: number;
  allPicked: boolean;
  onPickAll: (on: boolean) => void;
  folders: DictionaryFolder[];
  onMove: (targetId: string) => void;
  onClose: () => void;
  onLesson: (kind: LessonKind) => void;
};

/** One slim row on top of the cards while picking; it stays in view when the page scrolls. */
const SelectionBar = ({
  count,
  allPicked,
  onPickAll,
  folders,
  onMove,
  onClose,
  onLesson,
}: SelectionBarProps) => {
  const enoughForLesson = count >= MIN_LESSON_WORDS;
  return (
    <section
      aria-label="Вибрані слова"
      className="@container sticky top-3 z-20 rounded-[20px] border-2 border-brand-300 bg-surface-card p-1.5 shadow-lg"
    >
      {/* Wide: one row. Narrow: picking and ✕ on top, what to do with the words under them. */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <button
          type="button"
          onClick={() => onPickAll(!allPicked)}
          className={cn(PILL, "h-9 border-0 bg-surface-muted px-3")}
        >
          <CheckSquare
            aria-hidden="true"
            className="size-4"
            strokeWidth={2.25}
          />
          {allPicked ? "Зняти всі" : "Вибрати всі"}
        </button>
        <p
          className="text-sm font-bold text-ink tabular-nums"
          aria-live="polite"
        >
          Вибрано: {count}
        </p>
        <div className="order-last flex w-full flex-wrap items-center gap-1.5 @3xl:order-none @3xl:ml-auto @3xl:w-auto">
          <MoveMenu folders={folders} onMove={onMove} disabled={count === 0} />
          {enoughForLesson && (
            <>
              <Button
                onClick={() => onLesson("lesson")}
                title="Граєте разом на занятті"
                className={cn("h-9 px-2.5 py-0 text-sm", KIND_BUTTON.lesson)}
              >
                <Presentation
                  aria-hidden="true"
                  className="size-4"
                  strokeWidth={2.25}
                />
                <span className="@md:hidden">Урок</span>
                <span className="hidden @md:inline">Створити урок</span>
              </Button>
            </>
          )}
          {count > 0 && !enoughForLesson && (
            <span className="px-1 text-sm font-semibold text-ink-muted">
              Урок — від {MIN_LESSON_WORDS} слів
            </span>
          )}
        </div>
        <IconButton
          label="Закрити вибір"
          icon={X}
          onClick={onClose}
          className="ml-auto size-9 @3xl:ml-0"
        />
      </div>
    </section>
  );
};
