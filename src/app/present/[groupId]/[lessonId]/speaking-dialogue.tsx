"use client";

import { Eye, Volume2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { speakEnglish } from "@/lib/speak";
import type { SpeakingDialogue } from "@/lib/teacher-store";
import { BOARD_BUTTON_PRIMARY, BOARD_BUTTON_QUIET } from "./lesson-board";
import { SlideCard } from "./slide-card";

const BUBBLE_TONES = ["bg-surface-card", "bg-lime-200"] as const;

/**
 * «Розіграйте діалог»: the situation on top, then the lines appear one by one like a chat,
 * so the class reads along and two children act it out. Each line can be heard.
 */
export const DialogueBoard = ({ dialogue }: { dialogue: SpeakingDialogue }) => {
  const [shown, setShown] = useState(1);
  const speakers = [...new Set(dialogue.lines.map((line) => line.speaker))];
  const allShown = shown >= dialogue.lines.length;

  const showNext = () => {
    const next = dialogue.lines[shown];
    if (!next) return;
    setShown(shown + 1);
    speakEnglish(next.text);
  };

  return (
    <SlideCard emoji="🎭" label="Розіграйте діалог">
      {dialogue.situation && (
        <p className="rounded-[18px] bg-gold-100 px-5 py-3 text-xl font-bold text-ink">
          <span aria-hidden="true">📍 </span>
          {dialogue.situation}
        </p>
      )}

      <ol aria-live="polite" lang="en" className="flex flex-col gap-3">
        {dialogue.lines.slice(0, shown).map((line, index) => {
          const side = Math.max(speakers.indexOf(line.speaker), 0) % 2;
          return (
            <li key={index} className={cn("flex items-end gap-3", side === 1 && "flex-row-reverse")}>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-600 font-display text-lg font-bold text-white">
                {line.speaker.slice(0, 2)}
              </span>
              <div
                className={cn(
                  "flex max-w-[75%] items-center gap-3 rounded-[22px] px-5 py-3 shadow-[0_4px_0_rgb(0_0_0/0.1)]",
                  BUBBLE_TONES[side],
                  side === 0 ? "rounded-bl-md" : "rounded-br-md",
                )}
              >
                <p className="text-2xl leading-snug font-bold text-ink">
                  <span className="mr-2 text-base font-bold text-ink-muted">{line.speaker}:</span>
                  {line.text}
                </p>
                <button
                  type="button"
                  onClick={() => speakEnglish(line.text)}
                  aria-label={`Послухати: ${line.text}`}
                  className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-line-strong bg-surface-card text-ink-brand hover:bg-brand-50 focus-visible:outline-none focus-visible:shadow-focus"
                >
                  <Volume2 aria-hidden="true" className="size-5" strokeWidth={2.25} />
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap justify-center gap-3">
        {!allShown && (
          <>
            <button type="button" onClick={showNext} className={BOARD_BUTTON_PRIMARY}>
              Наступна репліка ({shown} з {dialogue.lines.length})
            </button>
            <button type="button" onClick={() => setShown(dialogue.lines.length)} className={BOARD_BUTTON_QUIET}>
              <Eye aria-hidden="true" className="size-5" strokeWidth={2.5} />
              Показати все
            </button>
          </>
        )}
        {allShown && (
          <button type="button" onClick={() => setShown(1)} className={BOARD_BUTTON_QUIET}>
            Спочатку
          </button>
        )}
      </div>
    </SlideCard>
  );
};
