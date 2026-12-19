"use client";

import { EyeOff } from "lucide-react";
import { useReceivedPrompterCard } from "@/lib/teacher-prompter";

/**
 * «Слово для мене»: the teacher's own small window with the word of the round. It is not part of the shared
 * presentation tab, so the class doesn't see it.
 */
const PrompterPage = () => {
  const card = useReceivedPrompterCard();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ink p-6 text-center text-white">
      <p className="flex items-center gap-2 text-sm font-bold tracking-wide text-white/60 uppercase">
        <EyeOff aria-hidden="true" className="size-4" strokeWidth={2.5} />
        Лише для вчителя · не показуйте це вікно класу
      </p>
      {card ? (
        <>
          <p className="font-bold text-white/70 tabular-nums">
            {card.gameTitle} · слово {card.round} з {card.total} · {card.actorName}
          </p>
          <p lang="en" aria-live="polite" className="font-display text-6xl leading-tight font-bold text-balance">
            {card.word}
          </p>
          {card.translation && <p className="text-3xl font-semibold text-white/75">{card.translation}</p>}
        </>
      ) : (
        <p className="max-w-xs text-xl text-white/75">
          Тут з&apos;явиться слово, коли на уроці почнеться «Крокодил» або «Еліас» з пристроїв.
        </p>
      )}
    </main>
  );
};

export default PrompterPage;
