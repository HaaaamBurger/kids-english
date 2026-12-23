"use client";

import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play, RotateCcw, SkipForward, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { youtubeThumbnailSrc } from "@/lib/backend/lookup-api";
import { cn } from "@/lib/cn";
import {
  glossaryOf,
  keyWordsOf,
  lyricLines,
  normalizeTerm,
  slangWordsOf,
  splitLyricLine,
  tidyLyricLine,
  versesOf,
  type Verse,
  type LessonSong,
  type SongWord,
} from "@/lib/song";
import { speakEnglish } from "@/lib/speak";
import { youtubeIdOf } from "@/lib/video-quiz";
import { BOARD_BUTTON_PRIMARY, BOARD_BUTTON_QUIET } from "./lesson-board";
import { SlideCard } from "./slide-card";

type Mode = "explore" | "find";

const MODES: { id: Mode; label: string; emoji: string }[] = [
  { id: "explore", label: "Розбираємо слова", emoji: "🔎" },
  { id: "find", label: "Гра: знайди в пісні", emoji: "🎯" },
];

/** How long «Так!» stays on before the next word comes up. */
const NEXT_WORD_DELAY_MS = 1200;

const sameWord = (a: SongWord, b: SongWord) => normalizeTerm(a.term) === normalizeTerm(b.term);

/**
 * The song on the class screen: the lyrics with every word clickable. «Розбираємо» shows a word's translation on
 * hover and its card on click; «Гра» shows a Ukrainian word and the class finds it in the lyrics.
 */
export const SongBoard = ({ song }: { song: LessonSong }) => {
  const [mode, setMode] = useState<Mode>("explore");
  if (!song.lyrics.trim()) return <ListenMode song={song} />;

  return (
    <div className="flex flex-col gap-6">
      <div role="group" aria-label="Що робимо з піснею" className="flex flex-wrap justify-center gap-2">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            aria-pressed={item.id === mode}
            className="inline-flex items-center gap-2 rounded-full border-2 border-line-strong bg-surface-card px-5 py-2 text-lg font-bold text-ink transition-transform not-aria-pressed:hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97] aria-pressed:border-brand-600 aria-pressed:bg-brand-600 aria-pressed:text-white"
          >
            <span aria-hidden="true">{item.emoji}</span>
            {item.label}
          </button>
        ))}
      </div>
      {mode === "explore" ? <ExploreMode song={song} /> : <FindMode song={song} />}
    </div>
  );
};

const ExploreMode = ({ song }: { song: LessonSong }) => {
  const [selected, setSelected] = useState<SongWord | null>(null);
  const reader = useLyricsReader(song.lyrics);
  const keyWords = keyWordsOf(song.words);
  const slang = slangWordsOf(song.words);

  const select = (word: SongWord) => {
    setSelected(word);
    speakEnglish(word.term);
  };

  return (
    <div className="grid items-start gap-8 grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex flex-col gap-6">
        <Lyrics
          song={song}
          onWordClick={select}
          isWordMarked={(word) => Boolean(selected && sameWord(word, selected))}
          activeLine={reader.activeLine}
        />
        <WordChips title="Слова з пісні" words={keyWords} fill="bg-lime-300" onPick={select} />
      </div>
      <div className="flex flex-col gap-6">
        <SongPlayer song={song} reader={reader} />
        <WordCard word={selected} />
        <WordChips title="Сленг і розмовне" words={slang} fill="bg-peach-100" onPick={select} />
      </div>
    </div>
  );
};

/**
 * A song without lyrics in the lesson: the video plays right on the slide (with English subtitles when the video has
 * them) and its key words sit beside it; a word opens its card under them.
 */
const ListenMode = ({ song }: { song: LessonSong }) => {
  const [selected, setSelected] = useState<SongWord | null>(null);

  const select = (word: SongWord) => {
    setSelected(word);
    speakEnglish(word.term);
  };

  return (
    <div className="grid items-start gap-8 grid-cols-[40rem_minmax(0,1fr)]">
      <SongPlayer song={song} />
      <div className="flex flex-col gap-6">
        <WordChips title="Слова з пісні" words={keyWordsOf(song.words)} fill="bg-lime-300" onPick={select} />
        {selected && <WordCard word={selected} />}
      </div>
    </div>
  );
};

type LyricsProps = {
  song: LessonSong;
  onWordClick: (word: SongWord) => void;
  /** Highlighted: the open word, or the words the class has already found. */
  isWordMarked: (word: SongWord) => boolean;
  /** In the game the translations stay hidden. */
  showHints?: boolean;
  /** The line the device voice is reading now. */
  activeLine?: number | null;
};

/**
 * The lyrics one verse at a time, so they fit the screen without scrolling: the arrows go to the next verse, and
 * while the device reads aloud the verse being read shows. Glossary words are buttons with their translation on hover.
 */
const Lyrics = ({ song, onWordClick, isWordMarked, showHints = true, activeLine = null }: LyricsProps) => {
  const glossary = glossaryOf(song.words);
  const lines = lyricLines(song.lyrics);
  const verses = versesOf(lines);
  const [pickedVerse, setPickedVerse] = useState(0);
  const readVerse = activeLine === null ? -1 : verses.findIndex((verse) => verse.lines.includes(activeLine));
  const verseIndex = readVerse >= 0 ? readVerse : Math.min(pickedVerse, verses.length - 1);

  return (
    <div lang="en" className="flex flex-col gap-4 rounded-[24px] bg-surface-card px-9 py-8 shadow-[0_5px_0_rgb(0_0_0/0.14)]">
      {verses.length > 1 && <VerseSwitch index={verseIndex} verses={verses} onPick={setPickedVerse} />}
      <div>
        {(verses[verseIndex]?.lines ?? []).map((lineIndex) => (
          <p
            key={lineIndex}
            className={cn(
              "-mx-3 rounded-[14px] px-3 text-3xl leading-[1.9] text-ink transition-colors",
              activeLine === lineIndex && "bg-gold-100",
            )}
          >
            {splitLyricLine(tidyLyricLine(lines[lineIndex] ?? ""), glossary).map((piece, pieceIndex) =>
              piece.kind === "text" ? (
                <span key={pieceIndex}>{piece.text}</span>
              ) : (
                <LyricWord
                  key={pieceIndex}
                  text={piece.text}
                  word={piece.word}
                  isMarked={isWordMarked(piece.word)}
                  showHint={showHints}
                  onClick={() => onWordClick(piece.word)}
                />
              ),
            )}
          </p>
        ))}
      </div>
    </div>
  );
};

type VerseSwitchProps = { index: number; verses: Verse[]; onPick: (index: number) => void };

const verseTitle = (verse: Verse | undefined) => (verse?.isChorus ? "Приспів" : `Куплет ${verse?.number ?? 1}`);

const VERSE_ARROW =
  "flex size-11 items-center justify-center rounded-full bg-brand-600 text-white shadow-[0_4px_0_var(--color-brand-900)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 disabled:opacity-30 disabled:hover:translate-y-0";

const VerseSwitch = ({ index, verses, onPick }: VerseSwitchProps) => (
  <div lang="uk" className="flex items-center justify-between gap-4">
    <button
      type="button"
      onClick={() => onPick(index - 1)}
      disabled={index === 0}
      aria-label="Попередня частина пісні"
      className={VERSE_ARROW}
    >
      <ChevronLeft aria-hidden="true" className="size-6" strokeWidth={3} />
    </button>
    <p aria-live="polite" className="flex flex-col items-center font-display text-xl font-bold text-ink">
      {verseTitle(verses[index])}
      <span className="text-sm text-ink-muted tabular-nums">
        {index + 1} з {verses.length}
      </span>
    </p>
    <button
      type="button"
      onClick={() => onPick(index + 1)}
      disabled={index === verses.length - 1}
      aria-label="Наступна частина пісні"
      className={VERSE_ARROW}
    >
      <ChevronRight aria-hidden="true" className="size-6" strokeWidth={3} />
    </button>
  </div>
);

type LyricWordProps = {
  text: string;
  word: SongWord;
  isMarked: boolean;
  showHint: boolean;
  onClick: () => void;
};

const LyricWord = ({ text, word, isMarked, showHint, onClick }: LyricWordProps) => (
  // The hint starts at the word's left edge: centred, it ran off the card for the first word of a line.
  <button
    type="button"
    onClick={onClick}
    aria-label={showHint ? `${text} — ${word.translation}` : text}
    className={cn(
      "group relative rounded-[10px] px-1 transition-colors focus-visible:outline-none focus-visible:shadow-focus",
      isMarked
        ? "bg-brand-600 text-white"
        : word.isSlang
          ? "bg-peach-100 hover:bg-peach-100/70"
          : word.isKey
            ? "underline decoration-lime-500 decoration-4 underline-offset-8 hover:bg-brand-50"
            : "hover:bg-brand-50",
    )}
  >
    {text}
    {showHint && (
      <span
        lang="uk"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-0 z-20 mb-2 hidden rounded-[14px] bg-ink px-4 py-2 text-xl font-bold whitespace-nowrap text-white shadow-[0_5px_0_rgb(0_0_0/0.14)] group-hover:block group-focus-visible:block"
      >
        {word.translation}
      </span>
    )}
  </button>
);

/** The open word: big, its translation, the slang note and «Послухати». */
const WordCard = ({ word }: { word: SongWord | null }) => (
  <SlideCard label={word?.isSlang ? "Сленг" : "Слово"} emoji={word?.isSlang ? "😎" : "🔎"} className="px-7 pb-7">
    {word ? (
      <div className="flex flex-col items-start gap-3 pr-16">
        <p lang="en" aria-live="polite" className="font-display text-5xl leading-tight font-bold text-balance text-ink">
          {word.term}
        </p>
        <p className="text-3xl font-semibold text-ink-muted">{word.translation}</p>
        {word.note && <p className="rounded-[16px] bg-gold-100 px-4 py-2 text-xl text-ink">💡 {word.note}</p>}
        <button type="button" onClick={() => speakEnglish(word.term)} className={BOARD_BUTTON_PRIMARY}>
          <Volume2 aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Послухати
        </button>
      </div>
    ) : (
      <p className="pr-16 text-xl text-ink-muted">
        <span aria-hidden="true">👆 </span>
        <span lang="en">Click a word</span>
      </p>
    )}
  </SlideCard>
);

type WordChipsProps = {
  title: string;
  words: SongWord[];
  fill: string;
  onPick: (word: SongWord) => void;
};

const WordChips = ({ title, words, fill, onPick }: WordChipsProps) => {
  if (words.length === 0) return null;

  return (
    <section aria-label={title}>
      <h3 className="mb-3 text-lg font-bold tracking-wide text-ink-muted uppercase">{title}</h3>
      <ul lang="en" className="flex flex-wrap gap-2">
        {words.map((word, wordIndex) => (
          <li key={word.term}>
            <button
              type="button"
              onClick={() => onPick(word)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xl font-bold text-ink shadow-[0_4px_0_rgb(0_0_0/0.12)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
                fill,
                wordIndex % 2 === 0 ? "-rotate-1" : "rotate-1",
              )}
            >
              {word.term}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

const AUDIO_FILE = /\.(mp3|m4a|ogg|wav|aac)(\?|$)/i;

type LyricsReader = { activeLine: number | null; isReading: boolean; start: () => void; stop: () => void };

/** Without a recording the device voice reads the lyrics line by line, and the line being read lights up. */
const useLyricsReader = (lyrics: string): LyricsReader => {
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const lines = useRef<number[]>([]);

  const stop = () => {
    window.speechSynthesis?.cancel();
    setActiveLine(null);
  };

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const readFrom = (position: number) => {
    const all = lyricLines(lyrics);
    const lineIndex = lines.current[position];
    if (lineIndex === undefined) {
      setActiveLine(null);
      return;
    }
    setActiveLine(lineIndex);
    speakEnglish(all[lineIndex] ?? "", () => readFrom(position + 1));
  };

  const start = () => {
    lines.current = lyricLines(lyrics).flatMap((line, index) => (line.trim() ? [index] : []));
    readFrom(0);
  };

  return { activeLine, isReading: activeLine !== null, start, stop };
};

/**
 * The song itself: a YouTube video or an audio file when the lesson has a link; otherwise the device reads the
 * lyrics aloud and offers to find the song on YouTube.
 */
const SongPlayer = ({ song, reader }: { song: LessonSong; reader?: LyricsReader }) => {
  if (song.url && song.opensOnYouTube) return <YouTubeCard song={song} url={song.url} />;
  if (song.url && youtubeIdOf(song.url)) return <SongVideo song={song} url={song.url} />;
  if (song.url && AUDIO_FILE.test(song.url)) {
    return <audio controls src={song.url} className="w-full" aria-label={`Пісня ${song.title}`} />;
  }

  const search = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${song.title} song for kids`)}`;

  return (
    <section aria-label="Слухаємо пісню" className="flex flex-col gap-3 rounded-[24px] bg-surface-card p-5 shadow-[0_5px_0_rgb(0_0_0/0.14)]">
      <p className="font-display text-2xl font-bold text-ink">
        <span aria-hidden="true">🎵 </span>
        {song.title || "Пісня"}
      </p>
      {reader && (
        <button
          type="button"
          onClick={reader.isReading ? reader.stop : reader.start}
          className={reader.isReading ? BOARD_BUTTON_QUIET : BOARD_BUTTON_PRIMARY}
        >
          {reader.isReading ? (
            <Pause aria-hidden="true" className="size-5" strokeWidth={2.5} />
          ) : (
            <Play aria-hidden="true" className="size-5" strokeWidth={2.5} />
          )}
          {reader.isReading ? "Зупинити" : "Прочитати пісню вголос"}
        </button>
      )}
      {song.title && (
        <a href={search} target="_blank" rel="noreferrer" className={BOARD_BUTTON_QUIET}>
          <ExternalLink aria-hidden="true" className="size-5" strokeWidth={2.5} />
          Знайти пісню на YouTube
        </a>
      )}
    </section>
  );
};

/** A video whose owner doesn't let it play on other sites: its cover and a big button that opens it on YouTube. */
const YouTubeCard = ({ song, url }: { song: LessonSong; url: string }) => {
  const videoId = youtubeIdOf(url);

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="group relative block aspect-video w-full overflow-hidden rounded-[24px] bg-ink shadow-[0_5px_0_rgb(0_0_0/0.14)] focus-visible:outline-none focus-visible:shadow-focus"
    >
      {videoId && (
        // eslint-disable-next-line @next/next/no-img-element -- YouTube's own cover of the video, through the backend
        <img
          src={youtubeThumbnailSrc(videoId, "HIGH")}
          alt=""
          className="absolute inset-0 size-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
        />
      )}
      <span className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-ink/30">
        <span className="flex size-24 items-center justify-center rounded-full bg-brand-600 text-white shadow-[0_6px_0_var(--color-brand-900)] transition-transform group-hover:scale-105">
          <Play aria-hidden="true" className="ml-1 size-12 fill-current" />
        </span>
        <span className="rounded-full bg-white px-5 py-2 font-display text-xl font-bold text-ink">
          Слухати «{song.title}» на YouTube
        </span>
      </span>
    </a>
  );
};

/**
 * The video on the slide. English subtitles are switched on, so the class sees the words while it plays (when the
 * video has them). Some music videos refuse to play outside YouTube: the link under it opens the video there.
 */
const SongVideo = ({ song, url }: { song: LessonSong; url: string }) => {
  const videoId = youtubeIdOf(url);
  if (!videoId) return null;

  return (
    <div className="flex flex-col items-end gap-2">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&cc_load_policy=1&cc_lang_pref=en&hl=en`}
        title={song.title ? `Пісня «${song.title}»` : "Пісня"}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        // YouTube refuses to play an embed that doesn't say which site it is on.
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        className="aspect-video w-full rounded-[20px] border-2 border-line bg-ink shadow-[0_5px_0_rgb(0_0_0/0.14)]"
      />
      <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-base font-bold text-ink-muted underline-offset-4 hover:underline">
        <ExternalLink aria-hidden="true" className="size-4" strokeWidth={2.5} />
        Не грає? Відкрити на YouTube
        <span className="sr-only"> (відкриється в новій вкладці)</span>
      </a>
    </div>
  );
};

type Feedback = { kind: "right"; word: SongWord } | { kind: "wrong"; word: SongWord } | null;

/** The game: the screen shows a Ukrainian word, the class finds it in the lyrics, the teacher clicks it. */
const FindMode = ({ song }: { song: LessonSong }) => {
  const targets = [...keyWordsOf(song.words), ...slangWordsOf(song.words)];
  const [targetIndex, setTargetIndex] = useState(0);
  const [found, setFound] = useState<SongWord[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const target = targets[targetIndex];
  const isDone = targetIndex >= targets.length;

  const goNext = () => {
    setFeedback(null);
    setTargetIndex((value) => value + 1);
  };

  const checkWord = (word: SongWord) => {
    if (!target || feedback?.kind === "right") return;
    if (!sameWord(word, target)) {
      setFeedback({ kind: "wrong", word });
      return;
    }
    setFound((list) => [...list, target]);
    setFeedback({ kind: "right", word });
    speakEnglish(word.term);
    window.setTimeout(goNext, NEXT_WORD_DELAY_MS);
  };

  const restart = () => {
    setTargetIndex(0);
    setFound([]);
    setFeedback(null);
  };

  if (targets.length === 0) {
    return <p className="text-center text-xl text-ink-muted">Для гри потрібні ключові слова пісні: розберіть її з ШІ в редакторі уроку.</p>;
  }

  return (
    <div className="grid items-start gap-8 grid-cols-[minmax(0,1fr)_24rem]">
      <Lyrics
        song={song}
        onWordClick={checkWord}
        isWordMarked={(word) => found.some((item) => sameWord(item, word))}
        showHints={false}
      />
      <div className="flex flex-col gap-5">
        <SlideCard label={`Знайдено ${found.length} з ${targets.length}`} emoji="🎯" className="px-7 pb-7">
          {isDone || !target ? (
            <div className="flex flex-col items-start gap-4 pr-16">
              <p className="font-display text-5xl font-bold text-ink">🎉 Усі слова знайдено!</p>
              <button type="button" onClick={restart} className={BOARD_BUTTON_PRIMARY}>
                <RotateCcw aria-hidden="true" className="size-5" strokeWidth={2.5} />
                Ще раз
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-4 pr-16">
              <p className="text-xl font-semibold text-ink-muted">Знайди в пісні слово:</p>
              <p aria-live="polite" className="font-display text-5xl leading-tight font-bold text-balance text-ink">
                {target.translation}
              </p>
              <GameFeedback feedback={feedback} />
              <button type="button" onClick={goNext} className={BOARD_BUTTON_QUIET}>
                <SkipForward aria-hidden="true" className="size-5" strokeWidth={2.5} />
                Пропустити
              </button>
            </div>
          )}
        </SlideCard>
        <SongPlayer song={song} />
      </div>
    </div>
  );
};

const GameFeedback = ({ feedback }: { feedback: Feedback }) => {
  if (!feedback) return null;

  return feedback.kind === "right" ? (
    <p role="status" className="rounded-full bg-lime-300 px-5 py-2 text-2xl font-bold text-ink">
      ✓ Так! <span lang="en">{feedback.word.term}</span>
    </p>
  ) : (
    <p role="status" className="rounded-full bg-pink-100 px-5 py-2 text-2xl font-bold text-ink">
      Ні, <span lang="en">«{feedback.word.term}»</span> — це «{feedback.word.translation}». Шукаємо далі!
    </p>
  );
};
