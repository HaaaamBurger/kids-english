import { findBook } from "@/lib/catalog/books";
import type {
  DictionaryFolder,
  DictionaryWord,
  Group,
  GroupDictionary,
  Lesson,
  RemovedDictionaryWord,
  TeacherState,
  UnitContent,
} from "@/lib/teacher-store";
import { termKey } from "@/lib/word-groups";
import { parseLessonWords } from "@/lib/word-progress";

/*
  The group's dictionary: folders of words ("Unit 1", "Christmas", "Транспорт") that live apart
  from the lessons. Until the teacher changes it, it is built on the fly from the book's units and
  the lessons; after the first change it is saved and only grows when she asks.
  A word lives in one folder only, so moving a word never leaves a copy behind.
  One lesson is one folder: a Christmas lesson's words all go to «Christmas», even when the lesson
  sorts them into topics for its games (Tree & Home, Treats…). Those topics never become folders.
*/

export type DictionaryDraft = Omit<GroupDictionary, "updatedAt">;

/** A lesson or homework needs at least this many words for its games (the lesson form asks the same). */
export const MIN_LESSON_WORDS = 4;

type Sources = Pick<TeacherState, "lessons" | "units" | "books"> & {
  group: Group;
};

export const newFolderId = () =>
  `df-${Math.random().toString(36).slice(2, 10)}`;

/** Folder names are in English, as in the book; the usual topic names the lessons got in Ukrainian. */
const ENGLISH_TOPIC_TITLES: Record<string, string> = {
  транспорт: "Transport",
  професії: "Jobs",
  їжа: "Food",
  напої: "Drinks",
  фрукти: "Fruit",
  овочі: "Vegetables",
  "місця в місті": "Places in town",
  "шкільні предмети": "School subjects",
  "приміщення школи": "Rooms at school",
  "почуття й характер": "Feelings and character",
  "почуття і характер": "Feelings and character",
  почуття: "Feelings",
  емоції: "Feelings",
  "прикметники з прийменниками": "Adjectives + prepositions",
  упаковки: "Containers",
  тварини: "Animals",
  одяг: "Clothes",
  "сім’я": "Family",
  "сім'я": "Family",
  родина: "Family",
  кольори: "Colours",
  числа: "Numbers",
  погода: "Weather",
  спорт: "Sport",
  хобі: "Hobbies",
  дім: "Home",
  кухня: "Kitchen",
  меблі: "Furniture",
  "частини тіла": "Body parts",
  тіло: "Body",
  "дні тижня": "Days of the week",
  місяці: "Months",
  іграшки: "Toys",
  природа: "Nature",
  магазини: "Shops",
  дієслова: "Verbs",
  прикметники: "Adjectives",
  зима: "Winter",
  весна: "Spring",
  літо: "Summer",
  осінь: "Autumn",
  "нова тема": "New topic",
  "інші слова": "Other words",
};

export const englishTopicTitle = (title: string) =>
  ENGLISH_TOPIC_TITLES[title.trim().toLowerCase()] ?? title;

/** "My kitchen" from the unit's topic, or "Unit 3" when it has none. */
const unitFolderTitle = (title: string, content: UnitContent) =>
  content.topic.trim() || title;

/** The folder a lesson's words came from, so «Підтягнути нові слова» finds it again. */
const lessonSourceKey = (lessonId: string) => `${lessonId}:all`;

/**
 * Every folder the book and the lessons offer, each word in the first folder that claims it.
 * Each lesson claims its words first, all in one folder named after the lesson (lessons with the
 * same name share it); the units keep the rest. Units first, then the lessons, oldest first.
 * Ids follow the source, so a dictionary that isn't saved yet keeps the same folders between renders.
 */
export const folderCandidates = ({
  group,
  lessons,
  units,
  books,
}: Sources): DictionaryFolder[] => {
  const taken = new Set<string>();
  const claim = (words: DictionaryWord[]) =>
    words.filter((word) => {
      const key = termKey(word.term);
      if (!key || taken.has(key)) return false;
      taken.add(key);
      return true;
    });

  const groupLessons = lessons
    .filter((lesson) => lesson.groupId === group.id)
    .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt));
  const bookUnits = findBook(group.bookId, books)?.units ?? [];

  // Which unit each word belongs to: the unit's own words, then lessons made from a unit.
  const unitOfTerm = new Map<string, string>();
  bookUnits.forEach((unit) =>
    (units[unit.id]?.vocabulary ?? []).forEach((item) =>
      unitOfTerm.set(termKey(item.term), unit.id),
    ),
  );
  groupLessons.forEach((lesson) => {
    if (!lesson.unitId) return;
    parseLessonWords(lesson).forEach((word) => {
      const key = termKey(word.term);
      if (!unitOfTerm.has(key)) unitOfTerm.set(key, lesson.unitId ?? "");
    });
  });
  /** A lesson without a unit belongs to the unit most of its known words come from. */
  const guessUnit = (lesson: Lesson) => {
    if (lesson.unitId) return lesson.unitId;
    const counts = new Map<string, number>();
    parseLessonWords(lesson).forEach((word) => {
      const unitId = unitOfTerm.get(termKey(word.term));
      if (unitId) counts.set(unitId, (counts.get(unitId) ?? 0) + 1);
    });
    return [...counts.entries()].toSorted((a, b) => b[1] - a[1])[0]?.[0];
  };

  const lessonFolders = groupLessons.reduce<DictionaryFolder[]>(
    (folders, lesson) => {
      const title = lessonFolderTitle(lesson.topic);
      const words = claim(lessonAllWords(lesson));
      const sameName = folders.find(
        (folder) => termKey(folder.title) === termKey(title),
      );
      if (sameName) {
        sameName.words.push(...words);
        return folders;
      }

      return [
        ...folders,
        {
          id: `df-${lesson.id}:all`,
          title,
          source: "lesson",
          sourceKey: lessonSourceKey(lesson.id),
          unitId: guessUnit(lesson),
          words,
        },
      ];
    },
    [],
  );

  const unitFolders = bookUnits.flatMap((unit): DictionaryFolder[] => {
    const content = units[unit.id];
    if (!content) return [];
    return [
      {
        id: `df-${unit.id}`,
        title: unitFolderTitle(unit.title, content),
        source: "unit",
        sourceKey: unit.id,
        unitId: unit.id,
        words: claim(
          content.vocabulary.map((item) => ({
            term: item.term.trim(),
            translation: item.translation.trim(),
          })),
        ),
      },
    ];
  });

  // Sorted by the book: Get started, Unit 1, Unit 2…; folders of no unit go last.
  const unitOrder = (folder: DictionaryFolder) => {
    const index = bookUnits.findIndex((unit) => unit.id === folder.unitId);
    return index < 0 ? bookUnits.length : index;
  };
  return [...unitFolders, ...lessonFolders]
    .filter((folder) => folder.words.length > 0)
    .toSorted((a, b) => unitOrder(a) - unitOrder(b));
};

/** Adds the words the book and lessons have and the dictionary doesn't (nor were deleted). */
export const pullNewWords = (
  dictionary: DictionaryDraft,
  sources: Sources,
): { dictionary: DictionaryDraft; added: number } => {
  const known = new Set([
    ...dictionary.removedTerms,
    ...dictionary.folders.flatMap((folder) =>
      folder.words.map((word) => termKey(word.term)),
    ),
  ]);
  let folders = dictionary.folders;
  let added = 0;
  folderCandidates(sources).forEach((candidate) => {
    const fresh = candidate.words.filter((word) => {
      const key = termKey(word.term);
      if (known.has(key)) return false;
      known.add(key);
      return true;
    });
    if (fresh.length === 0) return;
    added += fresh.length;
    const target =
      folders.find(
        (folder) =>
          folder.sourceKey !== undefined &&
          folder.sourceKey === candidate.sourceKey,
      ) ??
      folders.find(
        (folder) => termKey(folder.title) === termKey(candidate.title),
      );
    folders = target
      ? folders.map((folder) =>
          folder.id === target.id
            ? { ...folder, words: [...folder.words, ...fresh] }
            : folder,
        )
      : [...folders, { ...candidate, words: fresh }];
  });
  return { dictionary: { ...dictionary, folders }, added };
};

/** The saved dictionary, or (before the first change) one built from the book and the lessons. */
export const groupDictionary = (
  state: Pick<TeacherState, "dictionaries" | "lessons" | "units" | "books">,
  group: Group,
): { dictionary: DictionaryDraft; saved: boolean } => {
  const stored = state.dictionaries[group.id];
  if (stored)
    return {
      dictionary: joinLessonTopicFolders(stored, state.lessons),
      saved: true,
    };
  return {
    dictionary: {
      folders: folderCandidates({ ...state, group }),
      removedTerms: [],
    },
    saved: false,
  };
};

export const dictionaryWordCount = (dictionary: DictionaryDraft) =>
  dictionary.folders.reduce((sum, folder) => sum + folder.words.length, 0);

const withoutTerms = (words: DictionaryWord[], keys: Set<string>) =>
  words.filter((word) => !keys.has(termKey(word.term)));

/** Puts the words into the folder, taking them out of every other folder. */
export const moveWords = (
  dictionary: DictionaryDraft,
  words: DictionaryWord[],
  targetId: string,
): DictionaryDraft => {
  const keys = new Set(words.map((word) => termKey(word.term)));
  return {
    removedTerms: dictionary.removedTerms.filter((key) => !keys.has(key)),
    removedWords: removedWordsOf(dictionary).filter(
      (word) => !keys.has(termKey(word.term)),
    ),
    folders: dictionary.folders.map((folder) => {
      const kept = withoutTerms(folder.words, keys);
      return folder.id === targetId
        ? { ...folder, words: [...kept, ...words] }
        : { ...folder, words: kept };
    }),
  };
};

/** How many deleted words are kept for «Повернути»; the oldest are forgotten (still not pulled back). */
const MAX_REMOVED_WORDS = 200;

/** The deleted words that can still be put back, newest first. */
export const removedWordsOf = (
  dictionary: DictionaryDraft,
): RemovedDictionaryWord[] => dictionary.removedWords ?? [];

/** Deletes the words; «Підтягнути нові слова» won't bring them back, «Повернути» will. */
export const removeWords = (
  dictionary: DictionaryDraft,
  terms: string[],
): DictionaryDraft => {
  const keys = new Set(terms.map(termKey));
  const removedAt = new Date().toISOString();
  const removed = dictionary.folders.flatMap((folder) =>
    folder.words
      .filter((word) => keys.has(termKey(word.term)))
      .map((word): RemovedDictionaryWord => ({
        term: word.term,
        translation: word.translation,
        partOfSpeech: word.partOfSpeech,
        folderId: folder.id,
        folderTitle: folder.title,
        unitId: folder.unitId,
        removedAt,
      })),
  );
  const removedKeys = new Set(removed.map((word) => termKey(word.term)));
  return {
    removedTerms: [...new Set([...dictionary.removedTerms, ...keys])],
    removedWords: [
      ...removed,
      ...removedWordsOf(dictionary).filter(
        (word) => !removedKeys.has(termKey(word.term)),
      ),
    ].slice(0, MAX_REMOVED_WORDS),
    folders: dictionary.folders.map((folder) => ({
      ...folder,
      words: withoutTerms(folder.words, keys),
    })),
  };
};

/**
 * Puts deleted words back into the folder they were in; a folder deleted meanwhile comes back
 * under its old name and unit. «Підтягнути нові слова» may bring these words again afterwards.
 */
export const restoreWords = (
  dictionary: DictionaryDraft,
  terms: string[],
): DictionaryDraft => {
  const keys = new Set(terms.map(termKey));
  let folders = dictionary.folders;
  removedWordsOf(dictionary)
    .filter((word) => keys.has(termKey(word.term)))
    .toReversed()
    .forEach((word) => {
      const key = termKey(word.term);
      const alreadyBack = folders.some((folder) =>
        folder.words.some((item) => termKey(item.term) === key),
      );
      if (alreadyBack) return;
      const entry: DictionaryWord = {
        term: word.term,
        translation: word.translation,
        partOfSpeech: word.partOfSpeech,
      };
      folders = folders.some((folder) => folder.id === word.folderId)
        ? folders.map((folder) =>
            folder.id === word.folderId
              ? { ...folder, words: [...folder.words, entry] }
              : folder,
          )
        : [
            ...folders,
            {
              id: word.folderId,
              title: word.folderTitle,
              source: "own",
              unitId: word.unitId,
              words: [entry],
            },
          ];
    });
  return {
    folders,
    removedTerms: dictionary.removedTerms.filter((key) => !keys.has(key)),
    removedWords: removedWordsOf(dictionary).filter(
      (word) => !keys.has(termKey(word.term)),
    ),
  };
};

/** Changes one word in place (its spelling or translation). */
export const editWord = (
  dictionary: DictionaryDraft,
  oldTerm: string,
  word: DictionaryWord,
): DictionaryDraft => {
  const oldKey = termKey(oldTerm);
  const newKey = termKey(word.term);
  return {
    ...dictionary,
    folders: dictionary.folders.map((folder) => ({
      ...folder,
      words: folder.words
        .filter((item) => newKey === oldKey || termKey(item.term) !== newKey)
        .map((item) => (termKey(item.term) === oldKey ? word : item)),
    })),
  };
};

export const addFolder = (
  dictionary: DictionaryDraft,
  title: string,
  words: DictionaryWord[] = [],
): { dictionary: DictionaryDraft; folderId: string } => {
  const folder: DictionaryFolder = {
    id: newFolderId(),
    title: title.trim() || "New folder",
    source: "own",
    words: [],
  };
  const withFolder = {
    ...dictionary,
    folders: [...dictionary.folders, folder],
  };
  return {
    dictionary:
      words.length > 0 ? moveWords(withFolder, words, folder.id) : withFolder,
    folderId: folder.id,
  };
};

/**
 * Puts every word of the other folders into the first one and drops the others («Зібрати в одну»).
 * The kept folder stays open for the children if any of them was.
 */
export const mergeFolders = (
  dictionary: DictionaryDraft,
  folderIds: string[],
): DictionaryDraft => {
  const [targetId, ...restIds] = folderIds;
  const target = dictionary.folders.find((folder) => folder.id === targetId);
  const rest = dictionary.folders.filter((folder) =>
    restIds.includes(folder.id),
  );
  if (!target || rest.length === 0) return dictionary;
  const moved = moveWords(
    dictionary,
    rest.flatMap((folder) => folder.words),
    target.id,
  );
  const forKids = [target, ...rest].some((folder) => folder.forKids);
  return {
    ...moved,
    folders: moved.folders.flatMap((folder) => {
      if (restIds.includes(folder.id)) return [];
      return folder.id === target.id
        ? [{ ...folder, forKids: forKids || undefined }]
        : [folder];
    }),
  };
};

/** Folders that share one name («Winter» from several lessons; «Зима» counts as «Winter»), two or more each. */
export const sameNameFolders = (
  dictionary: DictionaryDraft,
): { title: string; folderIds: string[]; words: number }[] => {
  const byName = new Map<string, DictionaryFolder[]>();
  dictionary.folders.forEach((folder) => {
    const key = termKey(englishTopicTitle(folder.title));
    byName.set(key, [...(byName.get(key) ?? []), folder]);
  });
  return [...byName.values()]
    .filter(
      (folders) =>
        folders.length > 1 && folders.some((folder) => folder.words.length > 0),
    )
    .map((folders) => ({
      title: folders[0]?.title ?? "",
      folderIds: folders.map((folder) => folder.id),
      words: folders.reduce((sum, folder) => sum + folder.words.length, 0),
    }));
};

/** Opens the folder for the children (they study it on their own as a topic) or closes it again. */
export const setFolderForKids = (
  dictionary: DictionaryDraft,
  folderId: string,
  forKids: boolean,
): DictionaryDraft => ({
  ...dictionary,
  folders: dictionary.folders.map((folder) =>
    folder.id === folderId
      ? { ...folder, forKids: forKids || undefined }
      : folder,
  ),
});

/** Puts the folder under a unit of the book, or under none (undefined). */
export const setFolderUnit = (
  dictionary: DictionaryDraft,
  folderId: string,
  unitId: string | undefined,
): DictionaryDraft => ({
  ...dictionary,
  folders: dictionary.folders.map((folder) =>
    folder.id === folderId ? { ...folder, unitId } : folder,
  ),
});

export const renameFolder = (
  dictionary: DictionaryDraft,
  folderId: string,
  title: string,
): DictionaryDraft => ({
  ...dictionary,
  folders: dictionary.folders.map((folder) =>
    folder.id === folderId
      ? { ...folder, title: title.trim() || folder.title }
      : folder,
  ),
});

/** Deletes the folder with its words (they count as deleted, so they aren't pulled back). */
export const deleteFolder = (
  dictionary: DictionaryDraft,
  folderId: string,
): DictionaryDraft => {
  const folder = dictionary.folders.find((item) => item.id === folderId);
  const removed = removeWords(
    dictionary,
    (folder?.words ?? []).map((word) => word.term),
  );
  return {
    ...removed,
    folders: removed.folders.filter((item) => item.id !== folderId),
  };
};

/** Moves the folder one place up (-1) or down (+1). */
export const shiftFolder = (
  dictionary: DictionaryDraft,
  folderId: string,
  step: -1 | 1,
): DictionaryDraft => {
  const index = dictionary.folders.findIndex(
    (folder) => folder.id === folderId,
  );
  const target = index + step;
  if (index < 0 || target < 0 || target >= dictionary.folders.length) {
    return dictionary;
  }
  const folders = [...dictionary.folders];
  const [moved] = folders.splice(index, 1);
  if (moved) folders.splice(target, 0, moved);
  return { ...dictionary, folders };
};

/**
 * Splits one folder into the topics the AI suggested; they come right after it.
 * Words the AI left out stay in the original folder, which is dropped if it ends up empty.
 */
export const splitFolder = (
  dictionary: DictionaryDraft,
  folderId: string,
  topics: { title: string; terms: string[] }[],
): DictionaryDraft => {
  const folder = dictionary.folders.find((item) => item.id === folderId);
  if (!folder) return dictionary;
  const byKey = new Map(folder.words.map((word) => [termKey(word.term), word]));
  const placed = new Set<string>();
  const parts = topics
    .map((topic): DictionaryFolder => ({
      id: newFolderId(),
      title: topic.title.trim() || "Topic",
      source: "own",
      unitId: folder.unitId,
      words: topic.terms.flatMap((term) => {
        const key = termKey(term);
        const word = byKey.get(key);
        if (!word || placed.has(key)) return [];
        placed.add(key);
        return [word];
      }),
    }))
    .filter((part) => part.words.length > 0);
  const rest = folder.words.filter((word) => !placed.has(termKey(word.term)));
  const kept = rest.length > 0 ? [{ ...folder, words: rest }] : [];
  return {
    ...dictionary,
    folders: dictionary.folders.flatMap((item) =>
      item.id === folderId ? [...kept, ...parts] : [item],
    ),
  };
};

/** "kitchen — кухня", as lessons keep their words. */
export const wordLine = (word: DictionaryWord) =>
  word.translation ? `${word.term} — ${word.translation}` : word.term;

/*
  «Створити урок» from the dictionary: the picked folders travel to the lesson form in this tab's
  sessionStorage (they can be long, so not in the address).
*/
const PICK_KEY = "kids-english.dictionary-pick";

export type DictionaryPick = {
  groupId: string;
  folders: { title: string; words: DictionaryWord[] }[];
};

export const storeDictionaryPick = (pick: DictionaryPick) => {
  try {
    window.sessionStorage.setItem(PICK_KEY, JSON.stringify(pick));
  } catch {
    // Storage blocked: the form opens empty, the teacher adds the words by hand.
  }
};

const isWord = (value: unknown): value is DictionaryWord =>
  typeof value === "object" &&
  value !== null &&
  "term" in value &&
  typeof value.term === "string" &&
  "translation" in value &&
  typeof value.translation === "string";

export const readDictionaryPick = (groupId: string): DictionaryPick | null => {
  try {
    const parsed: unknown = JSON.parse(
      window.sessionStorage.getItem(PICK_KEY) ?? "null",
    );
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("groupId" in parsed) ||
      parsed.groupId !== groupId ||
      !("folders" in parsed) ||
      !Array.isArray(parsed.folders)
    ) {
      return null;
    }
    const folders = parsed.folders.flatMap((folder: unknown) =>
      typeof folder === "object" &&
      folder !== null &&
      "title" in folder &&
      typeof folder.title === "string" &&
      "words" in folder &&
      Array.isArray(folder.words)
        ? [{ title: folder.title, words: folder.words.filter(isWord) }]
        : [],
    );
    return { groupId, folders };
  } catch {
    return null;
  }
};

/** Every word a lesson teaches: its own words, then the key words of its songs, each once. */
export const lessonAllWords = (
  lesson: Pick<Lesson, "words" | "scenario">,
): DictionaryWord[] => {
  const songs = [lesson.scenario?.song, ...(lesson.scenario?.moreSongs ?? [])];
  const songWords = songs.flatMap((song) =>
    (song?.words ?? [])
      .filter((word) => word.isKey || word.isSlang)
      .map((word) => ({
        term: word.term.trim(),
        translation: word.translation.trim(),
      })),
  );
  const seen = new Set<string>();
  return [...parseLessonWords(lesson), ...songWords].filter((word) => {
    const key = termKey(word.term);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/** The lesson's folder name in the dictionary: its topic without the emoji («Christmas 🎄» → «Christmas»). */
export const lessonFolderTitle = (topic: string) =>
  englishTopicTitle(
    topic.replace(/\s*\p{Extended_Pictographic}.*$/u, "").trim() || "Lesson",
  );

/** The lesson of a folder that holds one topic of a lesson ("lessonId:treats"), from older dictionaries. */
const topicFolderLessonId = (folder: DictionaryFolder) => {
  if (folder.source !== "lesson" || !folder.sourceKey) return undefined;
  const [lessonId, part] = folder.sourceKey.split(":");
  return part && folder.sourceKey !== lessonSourceKey(lessonId)
    ? lessonId
    : undefined;
};

/** Puts one lesson's topic folders into its lesson folder, or turns them into that folder. */
const joinOneLesson = (
  dictionary: DictionaryDraft,
  lessonId: string,
  title: string,
): DictionaryDraft => {
  const parts = dictionary.folders.filter(
    (folder) => topicFolderLessonId(folder) === lessonId,
  );
  const target =
    dictionary.folders.find(
      (folder) => folder.sourceKey === lessonSourceKey(lessonId),
    ) ??
    dictionary.folders.find(
      (folder) =>
        !topicFolderLessonId(folder) &&
        termKey(folder.title) === termKey(title),
    );
  const keptId = (target ?? parts[0]).id;
  const merged = mergeFolders(dictionary, [
    keptId,
    ...parts.map((folder) => folder.id).filter((id) => id !== keptId),
  ]);

  return {
    ...merged,
    folders: merged.folders.map((folder) =>
      folder.id === keptId
        ? {
            ...folder,
            title: target ? folder.title : title,
            sourceKey:
              folder.sourceKey === undefined || !target
                ? lessonSourceKey(lessonId)
                : folder.sourceKey,
          }
        : folder,
    ),
  };
};

/** Older dictionaries split a lesson's words into its topics; now a lesson's words live in one folder. */
const joinLessonTopicFolders = (
  dictionary: DictionaryDraft,
  lessons: Lesson[],
): DictionaryDraft => {
  const lessonIds = new Set(
    dictionary.folders.flatMap((folder) => topicFolderLessonId(folder) ?? []),
  );

  return [...lessonIds].reduce((joined, lessonId) => {
    const lesson = lessons.find((item) => item.id === lessonId);
    const firstPart = joined.folders.find(
      (folder) => topicFolderLessonId(folder) === lessonId,
    );
    const title = lesson
      ? lessonFolderTitle(lesson.topic)
      : (firstPart?.title ?? "Lesson");
    return joinOneLesson(joined, lessonId, title);
  }, dictionary);
};

/**
 * «Задати вчити» for a whole lesson: its words go into one folder named after the topic (the same folder again
 * if it is already there) and the folder opens for the children.
 */
export const giveWordsToKids = (
  dictionary: DictionaryDraft,
  title: string,
  words: DictionaryWord[],
): DictionaryDraft => {
  const existing = dictionary.folders.find(
    (folder) => termKey(folder.title) === termKey(title),
  );
  const { dictionary: withWords, folderId } = existing
    ? {
        dictionary: moveWords(dictionary, words, existing.id),
        folderId: existing.id,
      }
    : addFolder(dictionary, title, words);
  return setFolderForKids(withWords, folderId, true);
};
