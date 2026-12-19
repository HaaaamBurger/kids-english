"use client";

import {
  Bookmark,
  Headphones,
  ImagePlus,
  LoaderCircle,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { ListeningPlayer } from "@/components/listening-player";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { READY_LISTENINGS } from "@/lib/catalog/listenings";
import { cn } from "@/lib/cn";
import {
  AUDIO_ACCEPT,
  emptyListening,
  gapWordOf,
  hasSound,
  MAX_AUDIO_BYTES,
  MAX_LISTENING_ITEMS,
  type LessonListening,
  type ListeningItem,
} from "@/lib/listening";
import { shrinkPhoto } from "@/lib/photo-store";
import { storeAudioFile } from "@/lib/shared-base";
import {
  removeListening,
  saveListening,
  useTeacherState,
} from "@/lib/teacher-store";
import { emojiForWord } from "@/lib/word-emoji";

/** Pictures live inside the lesson itself, so they are kept small (about 15–25 KB). */
const ITEM_PICTURE_SIDE = 360;
const MAX_PICTURE_BYTES = 15 * 1024 * 1024;

type ListeningEditorProps = {
  value: LessonListening;
  onChange: (next: LessonListening) => void;
  error?: string;
};

/** «Аудіювання з картинками» in the lesson form: take a ready one or make your own. */
export const ListeningEditor = ({
  value,
  onChange,
  error,
}: ListeningEditorProps) => (
  <section
    aria-labelledby="listening-title"
    className="mt-6 flex flex-col gap-5 rounded-[20px] border-2 border-sky-100 bg-surface-card p-5"
  >
    <header>
      <h3
        id="listening-title"
        className="flex items-center gap-2 font-display text-lg font-bold text-ink"
      >
        <Headphones
          aria-hidden="true"
          className="size-5 text-sky-700"
          strokeWidth={2.5}
        />
        Аудіювання з картинками
      </h3>
    </header>
    {error && (
      <p role="alert" className="text-sm font-semibold text-ink-danger">
        {error}
      </p>
    )}
    <ListeningCollection value={value} onChange={onChange} />
    <SoundFields value={value} onChange={onChange} />
    <ItemsFields
      items={value.items}
      onChange={(items) => onChange({ ...value, items })}
    />
    <SaveToCollection key={value.title} value={value} />
  </section>
);

const sentencesLabel = (count: number) =>
  `${count} ${count < 5 ? "речення" : "речень"}`;

type PartProps = {
  value: LessonListening;
  onChange: (next: LessonListening) => void;
};

const ListeningCollection = ({ value, onChange }: PartProps) => {
  const own = useTeacherState().listenings ?? [];

  return (
    <div
      id="listening-collection"
      tabIndex={-1}
      role="group"
      aria-label="Збірка аудіювань"
      className="flex flex-col gap-3 focus-visible:outline-none"
    >
      <p className="text-sm font-bold text-ink">Готова збірка</p>
      <ul className="grid grid-cols-2 gap-2">
        {READY_LISTENINGS.map((ready) => (
          <li key={ready.id}>
            <CollectionCard
              emoji={ready.emoji}
              title={ready.title}
              detail={`${ready.level} · ${sentencesLabel(ready.items.length)}`}
              isPicked={isSameListening(ready, value)}
              onPick={() =>
                onChange({
                  title: ready.title,
                  script: ready.script,
                  items: ready.items,
                })
              }
            />
          </li>
        ))}
      </ul>
      {own.length > 0 && (
        <>
          <p className="mt-2 text-sm font-bold text-ink">Мої аудіювання</p>
          <ul className="grid grid-cols-2 gap-2">
            {own.map((item) => (
              <li key={item.id} className="flex items-center gap-1">
                <CollectionCard
                  emoji="🎧"
                  title={item.title || "Без назви"}
                  detail={item.url || item.fileId ? "мій запис" : "читає голос"}
                  isPicked={
                    value.title === item.title &&
                    value.script === item.script &&
                    value.url === item.url &&
                    value.fileId === item.fileId
                  }
                  onPick={() =>
                    onChange({
                      title: item.title,
                      script: item.script,
                      url: item.url,
                      fileId: item.fileId,
                      items: item.items,
                    })
                  }
                />
                <button
                  type="button"
                  onClick={() => removeListening(item.id)}
                  aria-label={`Прибрати зі збірки: ${item.title || "Без назви"}`}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-pink-100 hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
                >
                  <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <button
        type="button"
        onClick={() => onChange(emptyListening())}
        className="inline-flex items-center gap-1.5 self-start rounded-full px-2 py-1 text-sm font-bold text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
      >
        <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
        Своє аудіювання
      </button>
    </div>
  );
};

type CollectionCardProps = {
  emoji: string;
  title: string;
  detail: string;
  isPicked: boolean;
  onPick: () => void;
};

const CollectionCard = ({
  emoji,
  title,
  detail,
  isPicked,
  onPick,
}: CollectionCardProps) => (
  <button
    type="button"
    aria-pressed={isPicked}
    onClick={onPick}
    className="flex w-full min-w-0 items-center gap-3 rounded-[16px] border-2 border-line px-3 py-2 text-left transition-colors hover:border-brand-300 focus-visible:outline-none focus-visible:shadow-focus aria-pressed:border-brand-600 aria-pressed:bg-brand-50"
  >
    <span aria-hidden="true" className="text-2xl">
      {emoji}
    </span>
    <span className="flex min-w-0 flex-col">
      <span lang="en" className="truncate font-bold text-ink">
        {title}
      </span>
      <span className="text-xs font-semibold text-ink-muted">{detail}</span>
    </span>
  </button>
);

const SoundFields = ({ value, onChange }: PartProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [problem, setProblem] = useState("");
  const hasRecording = Boolean(value.url || value.fileId);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      setProblem("Це не аудіофайл. Підійде mp3, m4a, wav або ogg.");
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      setProblem("Файл завеликий: до 20 МБ.");
      return;
    }
    setProblem("");
    setIsUploading(true);
    try {
      const stored = await storeAudioFile(file);
      onChange({
        ...value,
        title: value.title || file.name.replace(/\.[^.]+$/, ""),
        url: undefined,
        fileId: undefined,
        ...stored,
      });
    } catch {
      setProblem(
        "Запис не завантажився. Спробуйте ще раз або вставте пряме посилання.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-[18px] bg-surface-muted p-4">
      <Field label="Назва" htmlFor="listening-name">
        <TextInput
          id="listening-name"
          lang="en"
          value={value.title}
          onChange={(event) =>
            onChange({ ...value, title: event.target.value })
          }
          placeholder="At the zoo"
          className="bg-surface-card"
        />
      </Field>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold text-ink">Запис</p>
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={inputRef}
            type="file"
            accept={AUDIO_ACCEPT}
            onChange={(event) => {
              void upload(event.target.files?.[0]);
              event.target.value = "";
            }}
            className="sr-only"
            tabIndex={-1}
            aria-label="Файл запису"
          />
          <Button
            variant="secondary"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            className="px-4 py-2 text-base"
          >
            {isUploading ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-5 animate-spin"
              />
            ) : (
              <Upload aria-hidden="true" className="size-5" strokeWidth={2.5} />
            )}
            {hasRecording ? "Замінити запис" : "Завантажити mp3"}
          </Button>
          {hasRecording && (
            <button
              type="button"
              onClick={() =>
                onChange({ ...value, url: undefined, fileId: undefined })
              }
              className="text-sm font-bold text-ink-danger hover:underline focus-visible:outline-none focus-visible:shadow-focus"
            >
              Прибрати запис
            </button>
          )}
        </div>
        <TextInput
          type="url"
          value={value.url ?? ""}
          onChange={(event) =>
            onChange({
              ...value,
              url: event.target.value || undefined,
              fileId: undefined,
            })
          }
          placeholder="або пряме посилання: https://…/audio.mp3"
          aria-label="Пряме посилання на запис"
          autoComplete="off"
          className="bg-surface-card"
        />
        {problem && (
          <p role="alert" className="text-sm font-semibold text-ink-danger">
            {problem}
          </p>
        )}
        {value.fileId && (
          <p className="text-sm text-ink-muted">
            Запис лише в цьому браузері: на своїх пристроях діти його не почують
          </p>
        )}
      </div>
      <Field
        label="Текст запису"
        htmlFor="listening-script"
        hint={
          hasRecording
            ? "Діти відкриють його після вправи"
            : "Прочитає голос пристрою. Кожна фраза з нового рядка, діалог: «Tom: Hello!»"
        }
      >
        <TextArea
          id="listening-script"
          lang="en"
          value={value.script}
          onChange={(event) =>
            onChange({ ...value, script: event.target.value })
          }
          placeholder={
            "Today our class is at the zoo.\nThe lion is sleeping in the sun."
          }
          className="min-h-32 bg-surface-card"
        />
      </Field>
      {hasSound(value) && (
        <ListeningPlayer
          key={`${value.url}-${value.fileId}-${value.script}`}
          listening={value}
        />
      )}
    </div>
  );
};

type ItemsFieldsProps = {
  items: ListeningItem[];
  onChange: (items: ListeningItem[]) => void;
};

const ItemsFields = ({ items, onChange }: ItemsFieldsProps) => (
  <div className="flex flex-col gap-3">
    <div>
      <p className="text-sm font-bold text-ink">Картинки й речення</p>
      <p className="mt-0.5 text-sm text-ink-muted">
        Пропущене слово — у [дужках]
      </p>
    </div>
    <ol className="flex flex-col gap-2">
      {items.map((item, index) => (
        <ItemRow
          key={item.id}
          item={item}
          number={index + 1}
          onChange={(patch) =>
            onChange(
              items.map((other) =>
                other.id === item.id ? { ...other, ...patch } : other,
              ),
            )
          }
          onRemove={() =>
            onChange(items.filter((other) => other.id !== item.id))
          }
        />
      ))}
    </ol>
    {items.length < MAX_LISTENING_ITEMS && (
      <Button
        variant="secondary"
        onClick={() =>
          onChange([...items, { id: crypto.randomUUID(), sentence: "" }])
        }
        className="self-start px-4 py-2 text-base"
      >
        <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
        Додати речення
      </Button>
    )}
  </div>
);

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

type ItemRowProps = {
  item: ListeningItem;
  number: number;
  onChange: (patch: Partial<ListeningItem>) => void;
  onRemove: () => void;
};

const ItemRow = ({ item, number, onChange, onRemove }: ItemRowProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState("");
  const word = gapWordOf(item.sentence);
  const isGapMissing = item.sentence.trim() !== "" && !word;

  const addPicture = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_PICTURE_BYTES) {
      setProblem("Картинка завелика: до 15 МБ.");
      return;
    }
    try {
      onChange({
        picture: await toDataUrl(await shrinkPhoto(file, ITEM_PICTURE_SIDE)),
      });
      setProblem("");
    } catch {
      setProblem("Ця картинка не відкрилась. Спробуйте JPG або PNG.");
    }
  };

  return (
    <li className="flex flex-col gap-1 rounded-[16px] border-2 border-line p-2">
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={(event) => {
            void addPicture(event.target.files?.[0]);
            event.target.value = "";
          }}
          className="sr-only"
          tabIndex={-1}
          aria-label={`Картинка до речення ${number}`}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-label={`${item.picture ? "Замінити" : "Додати"} картинку до речення ${number}`}
          title="Завантажити картинку"
          className="group relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-sky-100 text-3xl focus-visible:outline-none focus-visible:shadow-focus"
        >
          <PicturePreview item={item} word={word} />
        </button>
        <div className="min-w-0 flex-1">
          <TextInput
            lang="en"
            value={item.sentence}
            onChange={(event) => onChange({ sentence: event.target.value })}
            placeholder="The lion is [sleeping]."
            aria-label={`Речення ${number}`}
            aria-invalid={isGapMissing}
            className="bg-surface-card py-2.5"
          />
        </div>
        <div className="w-16 shrink-0">
          <TextInput
            value={item.emoji ?? ""}
            onChange={(event) =>
              onChange({ emoji: event.target.value || undefined })
            }
            placeholder="🦁"
            aria-label={`Емодзі замість картинки до речення ${number}`}
            className="bg-surface-card px-2 py-2.5 text-center"
          />
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Прибрати речення ${number}`}
          className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-pink-100 hover:text-ink-danger focus-visible:outline-none focus-visible:shadow-focus"
        >
          <Trash2 aria-hidden="true" className="size-4" strokeWidth={2.5} />
        </button>
      </div>
      {item.picture && (
        <RowNote>
          <button
            type="button"
            onClick={() => onChange({ picture: undefined })}
            className="font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
          >
            Прибрати картинку
          </button>
        </RowNote>
      )}
      {isGapMissing && (
        <RowNote isProblem>Візьміть одне слово в [дужки].</RowNote>
      )}
      {problem && <RowNote isProblem>{problem}</RowNote>}
    </li>
  );
};

const RowNote = ({
  isProblem = false,
  children,
}: {
  isProblem?: boolean;
  children: ReactNode;
}) => (
  <p
    className={cn(
      "pl-16 text-sm",
      isProblem ? "font-semibold text-ink-danger" : "text-ink-muted",
    )}
  >
    {children}
  </p>
);

const PicturePreview = ({
  item,
  word,
}: {
  item: ListeningItem;
  word: string;
}) => {
  if (item.picture)
    // eslint-disable-next-line @next/next/no-img-element -- a data address, nothing for the optimizer
    return <img src={item.picture} alt="" className="size-full object-cover" />;
  const emoji = item.emoji ?? (word ? emojiForWord(word) : undefined);

  return emoji ? (
    <span aria-hidden="true">{emoji}</span>
  ) : (
    <ImagePlus
      aria-hidden="true"
      className="size-6 text-sky-700"
      strokeWidth={2.25}
    />
  );
};

/** A ready one with another recording, picture or sentence is already the teacher's own. */
const isSameListening = (ready: LessonListening, value: LessonListening) =>
  !value.url &&
  !value.fileId &&
  ready.title === value.title &&
  ready.script === value.script &&
  JSON.stringify(ready.items) === JSON.stringify(value.items);

const SaveToCollection = ({ value }: { value: LessonListening }) => {
  const [isSaved, setIsSaved] = useState(false);
  const isUntouched = READY_LISTENINGS.some((ready) =>
    isSameListening(ready, value),
  );
  if (isUntouched || !value.title.trim() || !hasSound(value)) return null;

  return (
    <button
      type="button"
      disabled={isSaved}
      onClick={() => {
        saveListening(value);
        setIsSaved(true);
      }}
      className="inline-flex items-center gap-2 self-start rounded-full bg-lime-200 px-4 py-2 font-bold text-ink hover:bg-lime-300 focus-visible:outline-none focus-visible:shadow-focus"
    >
      <Bookmark aria-hidden="true" className="size-5" strokeWidth={2.5} />
      {isSaved ? "Збережено в «Мої аудіювання»" : "Зберегти в «Мої аудіювання»"}
    </button>
  );
};
