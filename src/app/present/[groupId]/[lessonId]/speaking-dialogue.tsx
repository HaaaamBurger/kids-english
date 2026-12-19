"use client";

import { Eye, EyeOff, Shuffle, Volume2 } from "lucide-react";
import { useState } from "react";
import type { BoardPlayer } from "@/app/play/[groupId]/lesson/[lessonId]/board-game";
import { GroupAvatar } from "@/components/group-avatar";
import { cn } from "@/lib/cn";
import { speakEnglish } from "@/lib/speak";
import type { DialogueRole, SpeakingDialogue } from "@/lib/teacher-store";
import { BOARD_BUTTON_QUIET } from "./lesson-board";
import { SlideCard } from "./slide-card";

const ROLE_TONES = ["bg-gold-100", "bg-lime-200"] as const;
const PHRASE_FILLS = ["bg-surface-card", "bg-peach-100", "bg-brand-100"] as const;

/** A dialogue saved before roles existed: its speakers become the roles, with no task. */
const rolesOf = (dialogue: SpeakingDialogue): DialogueRole[] =>
  dialogue.roles?.length
    ? dialogue.roles
    : [...new Set(dialogue.lines.map((line) => line.speaker))].map((title) => ({ title, task: "" }));

/** The next pair of children: the two after the current pair, round the group. */
const nextPair = (players: BoardPlayer[], pairIndex: number) =>
  players.length < 2 ? players : [0, 1].map((offset) => players[(pairIndex * 2 + offset) % players.length] as BoardPlayer);

/**
 * «Розіграйте діалог»: the situation, two children of the group in its roles with what each has to do, and phrases to
 * build their own lines from. The children make the dialogue up themselves; a sample stays hidden until asked for.
 */
export const DialogueBoard = ({ dialogue, classPlayers }: { dialogue: SpeakingDialogue; classPlayers: BoardPlayer[] }) => {
  const [pairIndex, setPairIndex] = useState(0);
  const [isSampleShown, setIsSampleShown] = useState(false);
  const roles = rolesOf(dialogue);
  const pair = nextPair(classPlayers, pairIndex);
  const phrases = dialogue.phrases ?? [];

  return (
    <SlideCard emoji="🎭" label="Розіграйте діалог — своїми словами">
      {dialogue.situation && (
        <p className="pr-20 text-2xl font-bold text-balance text-ink">
          <span aria-hidden="true">📍 </span>
          {dialogue.situation}
        </p>
      )}

      <ul className="grid grid-cols-2 gap-4">
        {roles.slice(0, 2).map((role, roleIndex) => (
          <RoleCard key={role.title} role={role} player={pair[roleIndex]} tone={ROLE_TONES[roleIndex % ROLE_TONES.length]} />
        ))}
      </ul>

      {phrases.length > 0 && <PhraseChips phrases={phrases} />}

      <div className="flex flex-wrap justify-center gap-3">
        {classPlayers.length > 2 && (
          <button type="button" onClick={() => setPairIndex(pairIndex + 1)} className={BOARD_BUTTON_QUIET}>
            <Shuffle aria-hidden="true" className="size-5" strokeWidth={2.5} />
            Наступна пара
          </button>
        )}
        {dialogue.lines.length > 0 && (
          <button type="button" onClick={() => setIsSampleShown(!isSampleShown)} aria-expanded={isSampleShown} className={BOARD_BUTTON_QUIET}>
            {isSampleShown ? (
              <EyeOff aria-hidden="true" className="size-5" strokeWidth={2.5} />
            ) : (
              <Eye aria-hidden="true" className="size-5" strokeWidth={2.5} />
            )}
            {isSampleShown ? "Сховати приклад" : "Показати приклад"}
          </button>
        )}
      </div>

      {isSampleShown && <SampleLines dialogue={dialogue} />}
    </SlideCard>
  );
};

const RoleCard = ({ role, player, tone }: { role: DialogueRole; player?: BoardPlayer; tone: string }) => (
  <li className={cn("flex flex-col gap-2 rounded-[22px] px-6 py-4 shadow-[0_4px_0_rgb(0_0_0/0.1)]", tone)}>
    <p className="flex items-center gap-3 font-display text-2xl font-bold text-ink">
      {player && <GroupAvatar avatar={player.avatar} size="sm" className="rounded-full" />}
      {player ? `${player.name} — ${role.title}` : role.title}
    </p>
    {role.task && <p className="text-xl text-ink">{role.task}</p>}
  </li>
);

/** Phrases to build lines from; a click reads one aloud. */
const PhraseChips = ({ phrases }: { phrases: string[] }) => (
  <section aria-label="Фрази-підказки">
    <h3 className="mb-3 text-lg font-bold tracking-wide text-ink-muted uppercase">Фрази-підказки</h3>
    <ul lang="en" className="flex flex-wrap gap-3">
      {phrases.map((phrase, phraseIndex) => (
        <li key={phrase}>
          <button
            type="button"
            onClick={() => speakEnglish(phrase.replaceAll("…", ""))}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-5 py-2 text-xl font-bold text-ink shadow-[0_4px_0_rgb(0_0_0/0.12)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.97]",
              PHRASE_FILLS[phraseIndex % PHRASE_FILLS.length],
              phraseIndex % 2 === 0 ? "-rotate-1" : "rotate-1",
            )}
          >
            {phrase}
            <Volume2 aria-hidden="true" className="size-4 text-ink-brand" strokeWidth={2.5} />
          </button>
        </li>
      ))}
    </ul>
  </section>
);

const SampleLines = ({ dialogue }: { dialogue: SpeakingDialogue }) => (
  <ol lang="en" className="flex flex-col gap-1.5 rounded-[18px] bg-surface-card px-6 py-4 text-xl text-ink">
    {dialogue.lines.map((line, index) => (
      <li key={index}>
        <span className="font-bold text-ink-muted">{line.speaker}: </span>
        {line.text}
      </li>
    ))}
  </ol>
);
