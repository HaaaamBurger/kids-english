"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { GroupAvatar } from "@/components/group-avatar";
import { Button } from "@/components/ui/button";
import {
  isRemoteMode,
  useIsClient,
  useTeacherState,
} from "@/lib/teacher-store";
import {
  addDemoChild,
  demoAddedOn,
  isDemoGroup,
  removeDemoChild,
} from "./_components/demo-child";
import { parentHref } from "./_components/parent-data";

/** Test-only tools: never in production or with the database. */
const SHOW_DEMO_TOOLS = process.env.NODE_ENV !== "production";

const addedFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});

/** /parent: the children whose data is on this device, to open one's cabinet. */
const ParentIndexPage = () => {
  const { students, groups } = useTeacherState();
  const isClient = useIsClient();
  if (!isClient) return null;

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="font-display text-3xl font-bold text-ink">
        Кабінет батьків
      </h1>
      {students.length === 0 ? (
        <p className="mt-3 text-ink-muted">
          Тут поки нікого немає. Відкрийте особисте посилання дитини від
          вчительки на тому пристрої, де дитина грає.
        </p>
      ) : (
        <>
          <p className="mt-2 text-ink-muted">Оберіть дитину.</p>
          <ul className="mt-6 flex flex-col gap-3">
            {students.map((student) => {
              const group = groups.find((item) => item.id === student.groupId);
              const demo = SHOW_DEMO_TOOLS && isDemoGroup(group);
              return (
                <li key={student.id} className="flex items-center gap-3">
                  <Link
                    href={parentHref(student.id)}
                    className="flex flex-1 items-center gap-4 rounded-card border-2 border-line bg-surface-card p-4 transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:shadow-focus"
                  >
                    <GroupAvatar avatar={student.avatar} size="md" />
                    <span>
                      <span className="block font-display text-lg font-bold text-ink">
                        {student.name}
                      </span>
                      <span className="text-sm text-ink-muted">
                        група {group?.name ?? "—"}
                        {demo &&
                          group &&
                          ` · додано ${addedFormatter.format(demoAddedOn(group))}`}
                      </span>
                    </span>
                  </Link>
                  {demo && (
                    <Button
                      variant="secondary"
                      className="px-4 py-2 text-sm"
                      aria-label={`Видалити тестову дитину ${student.name}`}
                      onClick={() => {
                        if (
                          window.confirm(
                            `Видалити тестову дитину «${student.name}» і її тестову групу? Це не можна скасувати.`,
                          )
                        )
                          removeDemoChild(student.id, student.groupId);
                      }}
                    >
                      Видалити
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <DemoChildButton />
    </main>
  );
};

/** Development only, data kept in this browser: a made-up child to see the cabinet filled in. */
const DemoChildButton = () => {
  const router = useRouter();
  if (!SHOW_DEMO_TOOLS || isRemoteMode()) return null;
  return (
    <div className="mt-8 rounded-card border-2 border-dashed border-line-strong p-5">
      <p className="text-sm text-ink-muted">
        Для перевірки: тестова дитина з іграми, уроками й відгуком вчительки.
        Додається лише в цьому браузері.
      </p>
      <Button
        variant="secondary"
        className="mt-3 px-4 py-2 text-sm"
        onClick={() => router.push(parentHref(addDemoChild()))}
      >
        Додати тестову дитину
      </Button>
    </div>
  );
};

export default ParentIndexPage;
