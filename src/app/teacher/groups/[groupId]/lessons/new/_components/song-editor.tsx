"use client";

import { Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, TextArea, TextInput } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import {
  SONG_LYRICS_MAX_LENGTH,
  SONG_TITLE_MAX_LENGTH,
  SongWordsSchema,
  type SongWord,
  type SongWordsRequest,
} from "@/lib/song";
import { teacherAuthHeaders } from "@/lib/teacher-auth-headers";

export type SongDraft = {
  title: string;
  url: string;
  lyrics: string;
  words: SongWord[];
  /** Kept from a ready lesson: its video plays only on YouTube. */
  opensOnYouTube?: boolean;
};

type SongEditorProps = {
  draft: SongDraft;
  onChange: (patch: Partial<SongDraft>) => void;
};

type AiState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string };

/** Asks the AI for the song's glossary: every word in context, slang marked, the key words picked. */
const fetchSongWords = async (
  request: SongWordsRequest,
): Promise<{ words: SongWord[] } | { error: string }> => {
  try {
    const response = await fetch("/api/song-words", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(await teacherAuthHeaders()),
      },
      body: JSON.stringify(request),
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        body && typeof body === "object" && "error" in body
          ? String(body.error)
          : null;
      return { error: message ?? `Помилка сервера (${response.status}).` };
    }
    const parsed = SongWordsSchema.safeParse(body);
    return parsed.success
      ? parsed.data
      : { error: "ШІ повернув незрозумілу відповідь. Спробуйте ще раз." };
  } catch {
    return { error: "Немає зв’язку із сервером. Спробуйте ще раз." };
  }
};

/**
 * The song stage in the lesson form: title, YouTube link and the lyrics the teacher pastes herself. «Розібрати
 * слова з ШІ» fills the glossary; the teacher checks the translations and can fix any of them.
 */
export const SongEditor = ({ draft, onChange }: SongEditorProps) => {
  const [ai, setAi] = useState<AiState>({ status: "idle" });
  const hasLyrics = draft.lyrics.trim().length > 0;

  const analyzeLyrics = async () => {
    setAi({ status: "loading" });
    const result = await fetchSongWords({
      title: draft.title.trim() || undefined,
      lyrics: draft.lyrics.trim(),
    });
    if ("error" in result) {
      setAi({ status: "error", message: result.error });
      return;
    }
    onChange({ words: result.words });
    setAi({ status: "idle" });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Назва пісні" htmlFor="scenario-song-title">
          <TextInput
            id="scenario-song-title"
            value={draft.title}
            maxLength={SONG_TITLE_MAX_LENGTH}
            onChange={(event) => onChange({ title: event.target.value })}
            lang="en"
            autoComplete="off"
            placeholder="Jingle Bells"
          />
        </Field>
        <Field
          label="Посилання на YouTube"
          htmlFor="scenario-song-url"
          hint="Необов’язково: відео з’явиться поруч із текстом."
        >
          <TextInput
            id="scenario-song-url"
            value={draft.url}
            onChange={(event) => onChange({ url: event.target.value })}
            inputMode="url"
            autoComplete="off"
            placeholder="https://youtu.be/…"
            aria-describedby="scenario-song-url-hint"
          />
        </Field>
      </div>
      <Field
        label="Текст пісні"
        htmlFor="scenario-song-lyrics"
        hint={`Вставте текст сам (до ${SONG_LYRICS_MAX_LENGTH} символів). Порожній рядок — новий куплет.`}
      >
        <TextArea
          id="scenario-song-lyrics"
          value={draft.lyrics}
          maxLength={SONG_LYRICS_MAX_LENGTH}
          onChange={(event) => onChange({ lyrics: event.target.value })}
          lang="en"
          rows={8}
          aria-describedby="scenario-song-lyrics-hint"
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          onClick={analyzeLyrics}
          disabled={!hasLyrics || ai.status === "loading"}
          className="h-12 py-0 text-base"
        >
          <Sparkles aria-hidden="true" className="size-5" strokeWidth={2.5} />
          {ai.status === "loading"
            ? "Розбираю…"
            : draft.words.length > 0
              ? "Розібрати ще раз"
              : "Розібрати слова з ШІ"}
        </Button>
        <p className="text-sm text-ink-subtle">
          {draft.words.length > 0
            ? `${draft.words.length} слів і фраз з перекладом. Перевірте їх нижче.`
            : "ШІ перекладе кожне слово й позначить сленг. Без розбору етап не з’явиться."}
        </p>
      </div>
      {ai.status === "error" && (
        <p role="alert" className="text-sm font-semibold text-ink-danger">
          {ai.message}
        </p>
      )}
      {draft.words.length > 0 && (
        <SongWordsList
          words={draft.words}
          onChange={(words) => onChange({ words })}
        />
      )}
    </div>
  );
};

type SongWordsListProps = {
  words: SongWord[];
  onChange: (words: SongWord[]) => void;
};

/** Key words and slang open; the rest of the words folded away, all editable. */
const SongWordsList = ({ words, onChange }: SongWordsListProps) => {
  const updateWord = (term: string, patch: Partial<SongWord>) =>
    onChange(
      words.map((word) => (word.term === term ? { ...word, ...patch } : word)),
    );
  const removeWord = (term: string) =>
    onChange(words.filter((word) => word.term !== term));
  const featured = words.filter((word) => word.isKey || word.isSlang);
  const others = words.filter((word) => !word.isKey && !word.isSlang);
  const rowProps = { onUpdate: updateWord, onRemove: removeWord };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-bold text-ink">
        Ключові слова й сленг ({featured.length})
      </p>
      <ul className="flex flex-col gap-2">
        {featured.map((word) => (
          <SongWordRow key={word.term} word={word} {...rowProps} />
        ))}
      </ul>
      {others.length > 0 && (
        <details className="rounded-[16px] border-2 border-line px-3 py-2">
          <summary className="cursor-pointer text-sm font-bold text-ink">
            Інші слова пісні ({others.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-2">
            {others.map((word) => (
              <SongWordRow key={word.term} word={word} {...rowProps} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
};

type SongWordRowProps = {
  word: SongWord;
  onUpdate: (term: string, patch: Partial<SongWord>) => void;
  onRemove: (term: string) => void;
};

const SongWordRow = ({ word, onUpdate, onRemove }: SongWordRowProps) => (
  <li className="flex flex-wrap items-center gap-2 rounded-[16px] bg-surface-card px-3 py-2">
    <span lang="en" className="min-w-28 font-bold text-ink">
      {word.term}
    </span>
    <label className="sr-only" htmlFor={`song-word-${word.term}`}>
      Переклад «{word.term}»
    </label>
    <input
      id={`song-word-${word.term}`}
      value={word.translation}
      onChange={(event) =>
        onUpdate(word.term, { translation: event.target.value })
      }
      className="min-w-40 flex-1 rounded-[12px] border-2 border-line-control bg-surface-muted px-3 py-1.5 font-semibold text-ink focus:border-brand-500 focus:bg-surface-card focus:shadow-focus focus:outline-none"
    />
    <ChipToggle
      label="ключове"
      isOn={word.isKey}
      onToggle={() => onUpdate(word.term, { isKey: !word.isKey })}
    />
    <ChipToggle
      label="сленг"
      isOn={word.isSlang}
      onToggle={() => onUpdate(word.term, { isSlang: !word.isSlang })}
    />
    <button
      type="button"
      onClick={() => onRemove(word.term)}
      aria-label={`Прибрати «${word.term}»`}
      className="flex size-8 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
    >
      <X aria-hidden="true" className="size-4" strokeWidth={2.5} />
    </button>
    {word.note && (
      <p className="w-full pl-1 text-sm text-ink-muted">💡 {word.note}</p>
    )}
  </li>
);

const ChipToggle = ({
  label,
  isOn,
  onToggle,
}: {
  label: string;
  isOn: boolean;
  onToggle: () => void;
}) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={isOn}
    className={cn(
      "rounded-full border-2 px-3 py-1 text-sm font-bold focus-visible:outline-none focus-visible:shadow-focus",
      isOn
        ? "border-brand-600 bg-brand-600 text-white"
        : "border-line-strong text-ink-muted hover:bg-surface-muted",
    )}
  >
    {label}
  </button>
);
