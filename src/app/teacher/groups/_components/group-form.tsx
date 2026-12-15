"use client";

import { BookOpen, Clock, Flag, Gauge, UsersRound, Video } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { CheckMark } from "@/components/ui/check-mark";
import { Field, Select, TextInput } from "@/components/ui/field";
import { WorldPreview } from "@/components/world-preview";
import { BOOKS, CUSTOM_BOOK_ID, NO_BOOK_ID } from "@/lib/catalog/books";
import { LEVELS, levelIndex, type Level } from "@/lib/catalog/levels";
import { WORLDS, type WorldId } from "@/lib/catalog/worlds";
import { DEFAULT_AVATAR_ID } from "@/lib/catalog/avatars";
import { cn } from "@/lib/cn";
import { WEEKDAYS, isValidMeetingUrl, type Weekday } from "@/lib/schedule";
import {
  useTeacherState,
  type Group,
  type GroupAvatarChoice,
  type NewGroup,
} from "@/lib/teacher-store";
import { AvatarPicker } from "./avatar-picker";
import { BookUpload } from "./book-upload";

const MIN_STUDENTS = 1;
const FIRST_LESSON_HOUR = 7;
const LAST_LESSON_HOUR = 21;
const MINUTE_STEP = 15;

/** "07:00" … "21:45" every 15 minutes: lesson start times offered in the dropdown. */
const TIME_OPTIONS = Array.from(
  { length: (LAST_LESSON_HOUR - FIRST_LESSON_HOUR + 1) * (60 / MINUTE_STEP) },
  (_, index) => {
    const minutes = FIRST_LESSON_HOUR * 60 + index * MINUTE_STEP;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  },
);
const MAX_STUDENTS = 30;

type FormErrors = {
  name?: string;
  meetingUrl?: string;
  level?: string;
  customBook?: string;
};

const ERROR_FOCUS_TARGETS: Record<keyof FormErrors, string> = {
  name: "group-name",
  meetingUrl: "meeting-url",
  customBook: "custom-book-title",
  level: "group-target-level",
};

type GroupFormProps = {
  title: string;
  description: string;
  back: { href: string; label: string };
  submitLabel: string;
  /** Existing group when editing; empty for a new one. */
  initial?: Group;
  onSubmit: (values: NewGroup) => void;
};

export const GroupForm = ({
  title,
  description,
  back,
  submitLabel,
  initial,
  onSubmit,
}: GroupFormProps) => {
  const { books: ownBooks } = useTeacherState();
  const [name, setName] = useState(initial?.name ?? "");
  const [avatar, setAvatar] = useState<GroupAvatarChoice>(
    initial?.avatar ?? { kind: "preset", id: DEFAULT_AVATAR_ID },
  );
  const [studentCount, setStudentCount] = useState(initial?.studentCount ?? 2);
  const [scheduleDays, setScheduleDays] = useState<Weekday[]>(
    initial?.scheduleDays ?? [],
  );
  const [scheduleTime, setScheduleTime] = useState(initial?.scheduleTime ?? "");
  const [meetingUrl, setMeetingUrl] = useState(initial?.meetingUrl ?? "");
  const [worldId, setWorldId] = useState<WorldId>(initial?.worldId ?? "blocks");
  const [bookId, setBookId] = useState(initial?.bookId ?? "go-getter-3");
  const [customBookTitle, setCustomBookTitle] = useState(
    initial?.customBookTitle ?? "",
  );
  const [currentLevel, setCurrentLevel] = useState<Level>(
    initial?.currentLevel ?? "A2",
  );
  const [targetLevel, setTargetLevel] = useState<Level>(
    initial?.targetLevel ?? "A2+",
  );
  const [errors, setErrors] = useState<FormErrors>({});

  const isCustomBook = bookId === CUSTOM_BOOK_ID;

  const clearError = (key: keyof FormErrors) => {
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: FormErrors = {};
    if (!name.trim()) nextErrors.name = "Напишіть назву групи";
    if (meetingUrl.trim() && !isValidMeetingUrl(meetingUrl.trim())) {
      nextErrors.meetingUrl =
        "Вставте повне посилання, що починається з https://";
    }
    if (isCustomBook && !customBookTitle.trim())
      nextErrors.customBook = "Напишіть назву підручника або завантажте файл";
    if (levelIndex(targetLevel) < levelIndex(currentLevel))
      nextErrors.level = "Ціль не може бути нижчою за поточний рівень";
    setErrors(nextErrors);

    const firstError = (
      Object.keys(ERROR_FOCUS_TARGETS) as (keyof FormErrors)[]
    ).find((key) => nextErrors[key]);
    if (firstError) {
      document.getElementById(ERROR_FOCUS_TARGETS[firstError])?.focus();
      return;
    }

    onSubmit({
      name: name.trim(),
      studentCount,
      worldId,
      bookId,
      customBookTitle: isCustomBook ? customBookTitle.trim() : undefined,
      scheduleDays,
      scheduleTime: scheduleTime || undefined,
      meetingUrl: meetingUrl.trim() || undefined,
      avatar,
      currentLevel,
      targetLevel,
    });
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      <PageHeader title={title} description={description} back={back} />

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        <Card>
          <CardHeader title="Група" />
          <div className="grid grid-cols-[1fr_auto] gap-6">
            <Field
              label="Назва"
              htmlFor="group-name"
              hint="Як ви називаєте групу: «4-А», «Зірочки» або Stars"
              error={errors.name}
            >
              <TextInput
                id="group-name"
                icon={UsersRound}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  clearError("name");
                }}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={
                  errors.name ? "group-name-error" : "group-name-hint"
                }
                autoComplete="off"
              />
            </Field>
            <StudentCountField
              value={studentCount}
              onChange={setStudentCount}
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Фото групи"
            hint="Діти побачать його у своєму світі. Змінити можна будь-коли в налаштуваннях."
          />
          <AvatarPicker value={avatar} onChange={setAvatar} />
        </Card>

        <Card>
          <CardHeader
            title="Розклад і заняття"
            hint="Коли і де проходить живий урок. Можна заповнити пізніше."
          />
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end gap-6">
              <fieldset>
                <legend className="mb-2 text-sm font-bold text-ink">Дні</legend>
                <div className="flex gap-2">
                  {WEEKDAYS.map((day) => {
                    const selected = scheduleDays.includes(day.id);
                    return (
                      <button
                        key={day.id}
                        type="button"
                        aria-pressed={selected}
                        aria-label={day.long}
                        onClick={() =>
                          setScheduleDays((prev) =>
                            selected
                              ? prev.filter((item) => item !== day.id)
                              : [...prev, day.id],
                          )
                        }
                        className="flex size-12 items-center justify-center rounded-full border-2 border-line-control bg-surface-card font-bold text-ink transition-[transform,background-color] hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus active:scale-[0.95] aria-pressed:border-brand-600 aria-pressed:bg-brand-600 aria-pressed:text-white"
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div className="w-40">
                <Field label="Час" htmlFor="schedule-time">
                  <Select
                    id="schedule-time"
                    icon={Clock}
                    value={scheduleTime}
                    onChange={(event) => setScheduleTime(event.target.value)}
                  >
                    <option value="">Обрати</option>
                    {/* Keep an unusual saved time selectable even if it's off the 15-minute grid. */}
                    {scheduleTime && !TIME_OPTIONS.includes(scheduleTime) && (
                      <option value={scheduleTime}>{scheduleTime}</option>
                    )}
                    {TIME_OPTIONS.map((time) => (
                      <option key={time} value={time}>
                        {time}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </div>
            <Field
              label="Посилання на заняття"
              htmlFor="meeting-url"
              hint="Zoom, Google Meet чи Teams. Звідси ви й учні заходитимете на урок."
              error={errors.meetingUrl}
            >
              <TextInput
                id="meeting-url"
                type="url"
                inputMode="url"
                icon={Video}
                placeholder="https://zoom.us/j/…"
                value={meetingUrl}
                onChange={(event) => {
                  setMeetingUrl(event.target.value);
                  clearError("meetingUrl");
                }}
                aria-invalid={Boolean(errors.meetingUrl)}
                aria-describedby={
                  errors.meetingUrl ? "meeting-url-error" : "meeting-url-hint"
                }
                autoComplete="off"
              />
            </Field>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Світ"
            hint="Світ задає графіку й персонажів. Ігри в усіх світах однакові."
          />
          <fieldset>
            <legend className="sr-only">Світ групи</legend>
            <div className="grid grid-cols-3 gap-4">
              {WORLDS.map((world) => (
                <label
                  key={world.id}
                  className={cn(
                    "relative flex flex-col gap-3 rounded-[20px] border-2 p-3 transition-[transform,border-color,background-color]",
                    world.available
                      ? "cursor-pointer border-line hover:border-line-strong active:scale-[0.99] has-checked:border-brand-500 has-checked:bg-brand-50 has-focus-visible:shadow-focus"
                      : "cursor-not-allowed border-line bg-surface-disabled",
                  )}
                >
                  <input
                    type="radio"
                    name="world"
                    value={world.id}
                    checked={worldId === world.id}
                    disabled={!world.available}
                    onChange={() => setWorldId(world.id)}
                    className="sr-only"
                  />
                  <WorldPreview id={world.id} muted={!world.available} />
                  <div className="flex items-start justify-between gap-2 px-2 pb-2">
                    <span className="flex flex-col gap-1">
                      <span
                        className={cn(
                          "font-display text-lg font-bold",
                          world.available ? "text-ink" : "text-ink-muted",
                        )}
                      >
                        {world.title}
                      </span>
                      <span className="text-sm text-ink-muted">
                        {world.description}
                      </span>
                      {!world.available && (
                        <span className="mt-1">
                          <Badge>Пізніше</Badge>
                        </span>
                      )}
                    </span>
                    {world.available && (
                      <CheckMark checked={worldId === world.id} />
                    )}
                  </div>
                </label>
              ))}
            </div>
          </fieldset>
        </Card>

        <Card>
          <CardHeader title="Підручник і рівень" />
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-3 gap-6">
              <Field
                label="Підручник"
                htmlFor="group-book"
                hint="Юніти й слова беремо з нього"
              >
                <Select
                  id="group-book"
                  icon={BookOpen}
                  value={bookId}
                  onChange={(event) => {
                    setBookId(event.target.value);
                    clearError("customBook");
                  }}
                >
                  {BOOKS.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.title}
                    </option>
                  ))}
                  {ownBooks.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.title} (моя книга)
                    </option>
                  ))}
                  <option value={CUSTOM_BOOK_ID}>
                    Свій підручник (завантажити файл)
                  </option>
                  <option value={NO_BOOK_ID}>Без підручника, свої теми</option>
                </Select>
              </Field>
              <Field label="Рівень зараз" htmlFor="group-current-level">
                <Select
                  id="group-current-level"
                  icon={Gauge}
                  value={currentLevel}
                  onChange={(event) =>
                    setCurrentLevel(event.target.value as Level)
                  }
                >
                  {LEVELS.map((level) => (
                    <option key={level}>{level}</option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Ціль"
                htmlFor="group-target-level"
                hint="Від цілі залежить складність ігор"
                error={errors.level}
              >
                <Select
                  id="group-target-level"
                  icon={Flag}
                  value={targetLevel}
                  onChange={(event) => {
                    setTargetLevel(event.target.value as Level);
                    clearError("level");
                  }}
                  aria-invalid={Boolean(errors.level)}
                  aria-describedby={
                    errors.level
                      ? "group-target-level-error"
                      : "group-target-level-hint"
                  }
                >
                  {LEVELS.map((level) => (
                    <option key={level}>{level}</option>
                  ))}
                </Select>
              </Field>
            </div>
            {isCustomBook && (
              <BookUpload
                title={customBookTitle}
                onTitleChange={(value) => {
                  setCustomBookTitle(value);
                  clearError("customBook");
                }}
                titleError={errors.customBook}
              />
            )}
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit">{submitLabel}</Button>
        </div>
      </form>
    </div>
  );
};

type StudentCountFieldProps = {
  value: number;
  onChange: (value: number) => void;
};

const StudentCountField = ({ value, onChange }: StudentCountFieldProps) => (
  <div className="flex flex-col gap-2">
    <span id="student-count-label" className="text-sm font-bold text-ink">
      Кількість учнів
    </span>
    <div
      role="group"
      aria-labelledby="student-count-label"
      className="flex items-center gap-2"
    >
      <Button
        variant="secondary"
        className="size-12 px-0"
        aria-label="Менше учнів"
        disabled={value <= MIN_STUDENTS}
        onClick={() => onChange(value - 1)}
      >
        −
      </Button>
      <output
        aria-live="polite"
        className="w-12 text-center font-display text-2xl font-bold text-ink tabular-nums"
      >
        {value}
      </output>
      <Button
        variant="secondary"
        className="size-12 px-0"
        aria-label="Більше учнів"
        disabled={value >= MAX_STUDENTS}
        onClick={() => onChange(value + 1)}
      >
        +
      </Button>
    </div>
  </div>
);
