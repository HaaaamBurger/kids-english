"use client";

import type { ReactNode } from "react";
import { ChatThread } from "@/components/chat-thread";
import { PageHeader } from "@/components/page-header";
import { cn } from "@/lib/cn";
import { KID_LEVELS, kidDictionary } from "@/lib/kid-dictionary";
import { wordProgressFor } from "@/lib/word-progress";
import { useChild, type ChildData } from "./parent-data";
import { FLAT_CARD, GLASS_PANEL } from "./parent-shell";

const Panel = ({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) => <section className={cn(FLAT_CARD, "p-6", className)}>{children}</section>;

/** A section with nothing in it yet: one glass panel with a line of text. */
const Empty = ({ children }: { children: ReactNode }) => (
  <section className={GLASS_PANEL}>
    <p className="font-semibold text-ink-muted">{children}</p>
  </section>
);

/** Lists sit on a glass panel; every row is a flat card (DESIGN.md §2.1–2.2). */
const LIST = cn(GLASS_PANEL, "flex flex-col gap-3");

/** Renders a section once the child's data is in; the shell shows loading and "not found". */
const withChild = (Section: (props: { child: ChildData }) => ReactNode) => {
  const Page = () => {
    const { child } = useChild();
    return child ? <Section child={child} /> : null;
  };
  return Page;
};

const DictionarySection = ({ child }: { child: ChildData }) => {
  const { state, student, group } = child;
  const folders = kidDictionary(
    group.topics ?? [],
    wordProgressFor(
      state.lessons,
      state.completions.filter((item) => item.studentId === student.id),
      state.practices.filter((item) => item.studentId === student.id),
    ),
  );
  const words = folders.flatMap((folder) => folder.words);

  return (
    <>
      <PageHeader
        title="Словничок"
        description="Слова з уроків і як дитина їх знає за результатами ігор."
      />
      {words.length === 0 ? (
        <Empty>Слів поки немає: вони з’являться після перших уроків.</Empty>
      ) : (
        <div className={cn(GLASS_PANEL, "flex flex-col gap-4")}>
          <ul className="flex flex-wrap gap-2">
            {KID_LEVELS.map((level) => (
              <li
                key={level.level}
                className={cn(
                  "rounded-full border-2 px-3 py-1 text-sm font-bold text-ink",
                  level.chip,
                )}
              >
                {level.icon} {level.title}:{" "}
                {words.filter((word) => word.level === level.level).length}
              </li>
            ))}
          </ul>
          {folders.map((folder) => (
            <Panel key={folder.id}>
              <h2 className="font-display text-lg font-bold text-ink">
                {folder.title}
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {folder.words.map((word) => {
                  const level = KID_LEVELS.find(
                    (item) => item.level === word.level,
                  );
                  return (
                    <li
                      key={word.term}
                      title={level?.title}
                      className={cn(
                        "rounded-full border-2 px-3 py-1 text-sm text-ink",
                        level?.chip,
                      )}
                    >
                      <span className="font-bold">{word.term}</span>
                      {word.translation && (
                        <span className="text-ink-muted">
                          {" "}
                          · {word.translation}
                        </span>
                      )}
                      <span className="sr-only"> ({level?.title})</span>
                    </li>
                  );
                })}
              </ul>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
};

const ChatSection = ({ child }: { child: ChildData }) => (
  <>
    <PageHeader
      title="Чат з вчителькою"
      description={`${child.student.name} · група ${child.group.name}. Тестовий чат: повідомлення зберігаються лише в цьому браузері, вчителька бачить їх у «Вхідних».`}
    />
    <div className={cn(GLASS_PANEL, "max-w-3xl p-3")}>
      <ChatThread
        me="parent"
        studentId={child.student.id}
        groupId={child.group.id}
        messages={child.state.messages ?? []}
        otherName="Вчителька"
        emptyText="Тут ще немає повідомлень. Напишіть вчительці першими."
      />
    </div>
  </>
);

const SettingsSection = ({ child }: { child: ChildData }) => (
  <>
    <PageHeader title="Налаштування" />
    <section className={cn(GLASS_PANEL, "flex flex-col gap-2 text-ink")}>
      <p>
        Кабінет відкривається за особистим посиланням дитини, без пароля. Ми
        зберігаємо лише ім’я «{child.student.name}» і результати ігор, без
        прізвища й фото.
      </p>
      <p className="text-ink-muted">
        Якщо посилання потрапило не туди, попросіть вчительку зробити нове:
        старе одразу перестане працювати.
      </p>
    </section>
  </>
);

export const DictionaryPage = withChild(DictionarySection);
export const ChatPage = withChild(ChatSection);
export const SettingsPage = withChild(SettingsSection);
