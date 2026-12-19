"use client";

import { Pause, Play, RotateCcw, Turtle } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { spokenLines, type LessonListening } from "@/lib/listening";
import { videoSource } from "@/lib/shared-base";
import { canSpeak, speakEnglish, stopSpeaking } from "@/lib/speak";
import { formatTime } from "@/lib/video-quiz";

const NORMAL_RATE = 0.88;
const SLOW_RATE = 0.65;
const SLOW_FILE_RATE = 0.75;
const PAUSE_BETWEEN_LINES_MS = 450;
/** Each speaker of a dialogue gets a pitch of their own, so children hear who is talking. */
const SPEAKER_PITCHES = [1.15, 0.8, 1.4, 0.95];

type ListeningPlayerProps = { listening: LessonListening };

/** Plays the teacher's recording or, without one, reads the text with the device's voice. */
export const ListeningPlayer = ({ listening }: ListeningPlayerProps) =>
  listening.url?.trim() || listening.fileId ? (
    <RecordingPlayer url={listening.url?.trim()} fileId={listening.fileId} />
  ) : (
    <VoicePlayer script={listening.script} />
  );

const VoicePlayer = ({ script }: { script: string }) => {
  const lines = spokenLines(script);
  const speakers = [...new Set(lines.map((line) => line.speaker))];
  const [lineIndex, setLineIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSlow, setIsSlow] = useState(false);
  // Every start gets its own number: lines of an interrupted reading must not go on.
  const reading = useRef(0);

  useEffect(
    () => () => {
      reading.current += 1;
      stopSpeaking();
    },
    [],
  );

  const readFrom = (start: number, slow: boolean) => {
    const current = reading.current + 1;
    reading.current = current;
    const readLine = (index: number) => {
      if (reading.current !== current) return;
      const line = lines[index];
      if (!line) {
        setIsPlaying(false);
        setLineIndex(0);
        return;
      }
      setLineIndex(index);
      speakEnglish(
        line.text,
        () => window.setTimeout(() => readLine(index + 1), PAUSE_BETWEEN_LINES_MS),
        {
          rate: slow ? SLOW_RATE : NORMAL_RATE,
          pitch: SPEAKER_PITCHES[speakers.indexOf(line.speaker) % SPEAKER_PITCHES.length],
        },
      );
    };
    setIsPlaying(true);
    readLine(start);
  };

  const pause = () => {
    reading.current += 1;
    stopSpeaking();
    setIsPlaying(false);
  };

  const toggleSlow = () => {
    setIsSlow(!isSlow);
    if (isPlaying) readFrom(lineIndex, !isSlow);
  };

  if (!canSpeak())
    return <PlayerMessage>Цей браузер не вміє читати вголос. Спробуйте Chrome або Safari.</PlayerMessage>;

  return (
    <PlayerFrame
      isPlaying={isPlaying}
      isSlow={isSlow}
      onToggle={() => (isPlaying ? pause() : readFrom(lineIndex, isSlow))}
      onRestart={() => readFrom(0, isSlow)}
      onToggleSlow={toggleSlow}
      label={`${lineIndex + 1} / ${lines.length}`}
    >
      <ol aria-hidden="true" className="flex flex-1 gap-1">
        {lines.map((_, index) => (
          <li
            key={index}
            className={cn(
              "h-3 flex-1 rounded-full",
              index < lineIndex ? "bg-sky-700" : index === lineIndex && isPlaying ? "bg-brand-600" : "bg-ink/15",
            )}
          />
        ))}
      </ol>
    </PlayerFrame>
  );
};

const RecordingPlayer = ({ url, fileId }: { url?: string; fileId?: string }) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [source, setSource] = useState<string | null>(null);
  const [isBroken, setIsBroken] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSlow, setIsSlow] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let opened: string | null = null;
    videoSource({ url, fileId })
      .then((address) => {
        if (cancelled) return;
        opened = address;
        setSource(address);
        setIsBroken(!address);
      })
      .catch(() => {
        if (!cancelled) setIsBroken(true);
      });
    return () => {
      cancelled = true;
      if (opened?.startsWith("blob:")) URL.revokeObjectURL(opened);
    };
  }, [url, fileId]);

  const play = () => void audioRef.current?.play().catch(() => setIsBroken(true));

  const toggleSlow = () => {
    if (audioRef.current) audioRef.current.playbackRate = isSlow ? 1 : SLOW_FILE_RATE;
    setIsSlow(!isSlow);
  };

  const seek = (seconds: number) => {
    if (audioRef.current) audioRef.current.currentTime = seconds;
    setTime(seconds);
  };

  if (isBroken)
    return (
      <PlayerMessage>
        Запис не відкрився. Потрібен файл або пряме посилання на mp3, а не сторінка з плеєром.
      </PlayerMessage>
    );

  return (
    <PlayerFrame
      isPlaying={isPlaying}
      isSlow={isSlow}
      onToggle={() => (isPlaying ? audioRef.current?.pause() : play())}
      onRestart={() => {
        seek(0);
        play();
      }}
      onToggleSlow={toggleSlow}
      label={`${formatTime(time)} / ${formatTime(duration)}`}
    >
      {source && (
        <audio
          ref={audioRef}
          src={source}
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onLoadedMetadata={(event) => {
            const length = event.currentTarget.duration;
            setDuration(Number.isFinite(length) ? length : 0);
          }}
          onError={() => setIsBroken(true)}
        />
      )}
      <input
        type="range"
        min={0}
        max={duration || 1}
        step={0.1}
        value={time}
        onChange={(event) => seek(Number(event.target.value))}
        aria-label="Місце в записі"
        className="min-w-0 flex-1 accent-brand-600"
      />
    </PlayerFrame>
  );
};

const PlayerMessage = ({ children }: { children: ReactNode }) => (
  <p role="alert" className="w-full rounded-[20px] bg-peach-100 px-5 py-4 font-bold text-peach-700">
    {children}
  </p>
);

type PlayerFrameProps = {
  isPlaying: boolean;
  isSlow: boolean;
  onToggle: () => void;
  onRestart: () => void;
  onToggleSlow: () => void;
  label: string;
  children: ReactNode;
};

const ROUND_BUTTON =
  "flex size-11 shrink-0 items-center justify-center rounded-[14px] border-2 border-b-4 border-sky-700/30 bg-surface-card text-sky-700 focus-visible:outline-none focus-visible:shadow-focus active:translate-y-0.5 aria-pressed:bg-sky-700 aria-pressed:text-white";

const PlayerFrame = ({
  isPlaying,
  isSlow,
  onToggle,
  onRestart,
  onToggleSlow,
  label,
  children,
}: PlayerFrameProps) => (
  <div
    role="group"
    aria-label="Програвач"
    className="flex w-full flex-wrap items-center gap-3 rounded-[24px] border-[3px] border-b-[6px] border-sky-700/25 bg-sky-100 p-3"
  >
    <button
      type="button"
      onClick={onToggle}
      aria-label={isPlaying ? "Пауза" : "Слухати"}
      className="flex size-16 shrink-0 items-center justify-center rounded-[20px] border-[3px] border-b-[7px] border-brand-900 bg-brand-600 text-white transition-transform focus-visible:outline-none focus-visible:shadow-focus active:translate-y-1 active:border-b-[3px]"
    >
      {isPlaying ? (
        <Pause aria-hidden="true" className="size-8 fill-current" />
      ) : (
        <Play aria-hidden="true" className="size-8 fill-current" />
      )}
    </button>
    <button type="button" onClick={onRestart} aria-label="Спочатку" className={ROUND_BUTTON}>
      <RotateCcw aria-hidden="true" className="size-5" strokeWidth={2.5} />
    </button>
    <div className="order-last flex basis-full items-center gap-3 sm:order-none sm:flex-1 sm:basis-0">{children}</div>
    <span className="ml-auto shrink-0 text-sm font-bold text-sky-700 tabular-nums">{label}</span>
    <button
      type="button"
      onClick={onToggleSlow}
      aria-pressed={isSlow}
      aria-label="Повільніше"
      title="Повільніше"
      className={ROUND_BUTTON}
    >
      <Turtle aria-hidden="true" className="size-6" strokeWidth={2.25} />
    </button>
  </div>
);
