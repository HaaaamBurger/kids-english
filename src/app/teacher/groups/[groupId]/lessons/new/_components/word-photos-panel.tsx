"use client";

import { ChevronDown, Image as ImageIcon } from "lucide-react";
import { WordPhotoButton } from "@/components/word-photo";
import { useTeacherState } from "@/lib/teacher-store";
import { wordImageKey } from "@/lib/word-image";

/**
 * "Фото на картках": one photo slot per word of the lesson. Saved right away and by the word,
 * so the same photo shows wherever this word comes up (unit, other lessons).
 */
export const WordPhotosPanel = ({ terms }: { terms: string[] }) => {
  const { wordImages } = useTeacherState();
  const words = [...new Map(terms.filter(Boolean).map((term) => [wordImageKey(term), term])).values()];
  if (words.length === 0) return null;
  const withPhoto = words.filter((term) => wordImages[wordImageKey(term)]).length;

  return (
    <details className="group rounded-[20px] border-2 border-line bg-surface-card">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-[18px] px-4 py-3 font-bold text-ink focus-visible:outline-none focus-visible:shadow-focus [&::-webkit-details-marker]:hidden">
        <ImageIcon aria-hidden="true" className="size-5 text-brand-700" strokeWidth={2.25} />
        Фото на картках
        <span className="font-semibold text-ink-muted">
          · {withPhoto} з {words.length}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="ml-auto size-5 text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
          strokeWidth={2.5}
        />
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4">
        <p className="text-sm text-ink-muted">
          Натисніть на рамку біля слова: можна підібрати фото або завантажити своє. Фото з’явиться на
          картці цього слова в грі «Картки» і в розминці на уроці.
        </p>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2">
          {words.map((term) => (
            <li key={wordImageKey(term)} className="flex items-center gap-2 rounded-2xl bg-surface-muted p-1.5">
              <WordPhotoButton term={term} className="size-12 bg-surface-card" />
              <span lang="en" className="min-w-0 truncate text-sm font-bold text-ink">
                {term}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
};
