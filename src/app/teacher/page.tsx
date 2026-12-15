"use client";

import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Squiggle } from "@/components/squiggle";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-session";
import { useTeacherName } from "@/lib/teacher-name";
import {
  useIsClient,
  useTeacherState,
  type Group,
  type Lesson,
} from "@/lib/teacher-store";
import {
  EncourageCard,
  GroupsTable,
  MishelkaCard,
  RatingCard,
  TodoCard,
} from "./_components/dashboard/dashboard-sections";
import { WeekCalendar } from "./_components/dashboard/week-calendar";
import {
  groupRows,
  studentScores,
  teacherTodos,
  todaySlots,
} from "./_components/dashboard/dashboard-stats";

const greetingFor = (hour: number) =>
  hour < 12 ? "Доброго ранку" : hour < 18 ? "Добрий день" : "Добрий вечір";

/**
 * The cabinet's home, most urgent first: Мішелька with today, the week, the groups' progress;
 * on the right what to do, whom to cheer on, and who is on top. Built to stay tidy with one group or fifteen.
 */
const TeacherDashboardPage = () => {
  const state = useTeacherState();
  const { groups, lessons } = state;
  const isClient = useIsClient();
  const auth = useAuth();
  const name = useTeacherName(auth.status === "teacher" ? auth.email : null);
  const [query, setQuery] = useState("");
  const [now] = useState(() => Date.now());

  if (!isClient) return null;
  if (groups.length === 0) return <EmptyGroups />;

  const groupById = new Map(groups.map((group) => [group.id, group]));
  const rows = groupRows(state, now);
  const weekScores = studentScores(state, now, 7);
  const monthScores = studentScores(state, now, 30);
  const todos = teacherTodos(state, now);
  const slots = todaySlots(state, now);
  const searchTerm = query.trim().toLowerCase();
  const search = (
    <>
      <SearchField value={query} onChange={setQuery} />
      <ButtonLink
        href="/teacher/groups/new"
        className="h-10 gap-1 px-3.5 py-0 text-sm"
      >
        <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
        Нова група
      </ButtonLink>
    </>
  );

  return (
    <div className="relative isolate flex flex-col gap-4">
      {/* Colour under the glassy cards, as on the group page. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-8 -inset-y-6 -z-10"
      >
        <span className="absolute top-[22rem] -left-10 size-[30rem] rounded-full bg-brand-300/70 blur-3xl" />
        <span className="absolute top-10 -right-10 size-[26rem] rounded-full bg-lime-300/80 blur-3xl" />
        <span className="absolute top-[50%] left-1/3 size-[28rem] rounded-full bg-pink-200/70 blur-3xl" />
        <span className="absolute bottom-0 right-1/4 size-96 rounded-full bg-brand-300/60 blur-3xl" />
      </span>
      <div className="grid grid-cols-[minmax(0,1fr)_27rem] items-start gap-4">
        <div className="flex min-w-0 flex-col gap-4">
          <MishelkaCard
            greeting={greetingFor(new Date(now).getHours())}
            name={name}
            date={now}
            slots={slots}
            firstGroupId={groups[0]?.id}
          />
          <WeekCalendar state={state} now={now} />
          {searchTerm ? (
            <div className="flex flex-col gap-3">
              <div className="flex justify-end gap-2">{search}</div>
              <SearchResults
                term={searchTerm}
                groups={groups}
                lessons={lessons}
                groupById={groupById}
              />
            </div>
          ) : (
            <GroupsTable rows={rows} search={search} />
          )}
        </div>

        <aside aria-label="Справи і рейтинг" className="flex flex-col gap-4">
          <TodoCard todos={todos} groups={state.groups} />
          <EncourageCard scores={weekScores} />
          <RatingCard
            weekScores={weekScores}
            monthScores={monthScores}
            groups={rows}
          />
        </aside>
      </div>
    </div>
  );
};

type SearchFieldProps = { value: string; onChange: (value: string) => void };

const SearchField = ({ value, onChange }: SearchFieldProps) => (
  <label className="flex h-10 w-64 items-center gap-1.5 rounded-full border-2 border-line bg-surface-card px-3 focus-within:border-brand-400 focus-within:shadow-focus">
    <Search aria-hidden="true" className="size-4 shrink-0 text-ink-subtle" />
    <span className="sr-only">Пошук</span>
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder="Пошук"
      title="Пошук: група, тема чи слово"
      className="w-full min-w-0 truncate bg-transparent text-sm font-semibold text-ink placeholder:text-ink-subtle focus:outline-none"
    />
  </label>
);

type SearchResultsProps = {
  term: string;
  groups: Group[];
  lessons: Lesson[];
  groupById: Map<string, Group>;
};

const SearchResults = ({
  term,
  groups,
  lessons,
  groupById,
}: SearchResultsProps) => {
  const foundGroups = groups.filter((group) =>
    group.name.toLowerCase().includes(term),
  );
  const foundLessons = lessons.filter(
    (lesson) =>
      lesson.topic.toLowerCase().includes(term) ||
      lesson.words.some((word) => word.toLowerCase().includes(term)),
  );

  if (foundGroups.length === 0 && foundLessons.length === 0) {
    return (
      <Card className="text-center">
        <p className="font-display text-lg font-bold text-ink">
          Нічого не знайшлося
        </p>
        <p className="mt-1 text-ink-muted">
          Спробуйте назву групи, тему юніту або англійське слово.
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="mb-4 font-display text-lg font-bold text-ink">Знайдено</h2>
      <ul className="flex flex-col gap-2">
        {foundGroups.map((group) => (
          <SearchRow
            key={group.id}
            href={`/teacher/groups/${group.id}`}
            title={group.name}
            meta="Група"
          />
        ))}
        {foundLessons.map((lesson) => (
          <SearchRow
            key={lesson.id}
            href={`/teacher/groups/${lesson.groupId}`}
            title={lesson.topic}
            meta={`${lesson.kind === "homework" ? "Домашнє" : "Урок"} · ${groupById.get(lesson.groupId)?.name ?? ""}`}
          />
        ))}
      </ul>
    </Card>
  );
};

const SearchRow = ({
  href,
  title,
  meta,
}: {
  href: string;
  title: string;
  meta: string;
}) => (
  <li>
    <Link
      href={href}
      className="flex items-center justify-between rounded-block px-4 py-3 hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
    >
      <span className="font-bold text-ink">{title}</span>
      <span className="text-sm font-semibold text-ink-muted">{meta}</span>
    </Link>
  </li>
);

const EmptyGroups = () => (
  <div className="relative flex flex-col items-center overflow-hidden rounded-card border-2 border-line bg-surface-card px-8 py-16 text-center">
    <Squiggle className="-left-10 -top-6 w-56 text-lime-200" />
    <Squiggle
      variant="loop"
      className="-bottom-8 -right-10 w-56 text-brand-100"
    />
    <div aria-hidden="true" className="relative mb-6 flex items-end gap-1.5">
      <span className="size-9 rounded-xl bg-lime-200" />
      <span className="size-14 rounded-2xl bg-brand-500" />
      <span className="size-9 rounded-xl bg-pink-100" />
    </div>
    <h2 className="relative font-display text-2xl font-bold text-ink">
      Поки що немає жодної групи
    </h2>
    <p className="relative mt-2 max-w-md text-ink-muted">
      Створіть групу: оберіть світ, підручник і рівень. Потім отримаєте
      посилання, яке можна скинути учням.
    </p>
    <ButtonLink href="/teacher/groups/new" className="relative mt-6">
      Створити першу групу
    </ButtonLink>
  </div>
);

export default TeacherDashboardPage;
