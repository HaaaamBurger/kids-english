export const WEEKDAYS = [
  { id: "mon", short: "Пн", long: "понеділок" },
  { id: "tue", short: "Вт", long: "вівторок" },
  { id: "wed", short: "Ср", long: "середа" },
  { id: "thu", short: "Чт", long: "четвер" },
  { id: "fri", short: "Пт", long: "пʼятниця" },
  { id: "sat", short: "Сб", long: "субота" },
  { id: "sun", short: "Нд", long: "неділя" },
] as const;

export type Weekday = (typeof WEEKDAYS)[number]["id"];

type ScheduleSource = { scheduleDays?: Weekday[]; scheduleTime?: string };

/** "Вт, Чт · 16:00", or null when the group has no schedule yet. */
export const formatSchedule = ({
  scheduleDays = [],
  scheduleTime,
}: ScheduleSource) => {
  const days = WEEKDAYS.filter((day) => scheduleDays.includes(day.id)).map(
    (day) => day.short,
  );
  if (days.length === 0 && !scheduleTime) return null;
  return [days.join(", "), scheduleTime].filter(Boolean).join(" · ");
};

/** Full words for screen readers: "вівторок, четвер о 16:00". */
export const describeSchedule = ({
  scheduleDays = [],
  scheduleTime,
}: ScheduleSource) => {
  const days = WEEKDAYS.filter((day) => scheduleDays.includes(day.id)).map(
    (day) => day.long,
  );
  if (days.length === 0 && !scheduleTime) return null;
  return [days.join(", "), scheduleTime && `о ${scheduleTime}`]
    .filter(Boolean)
    .join(" ");
};

const MEETING_SERVICES = [
  { match: "zoom.us", label: "Zoom" },
  { match: "meet.google.com", label: "Google Meet" },
  { match: "teams.microsoft.com", label: "Teams" },
  { match: "teams.live.com", label: "Teams" },
];

export const meetingLabel = (url: string) => {
  try {
    const host = new URL(url).hostname;
    return (
      MEETING_SERVICES.find((service) => host.endsWith(service.match))?.label ??
      "Заняття онлайн"
    );
  } catch {
    return "Заняття онлайн";
  }
};

export const isValidMeetingUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

const JS_DAY_TO_WEEKDAY: Weekday[] = [
  "sun",
  "mon",
  "tue",
  "wed",
  "thu",
  "fri",
  "sat",
];

export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const todayIso = () => toIsoDate(new Date());

/** Next `count` dates (today included) that fall on the group's lesson days. */
export const nextLessonDates = (scheduleDays: Weekday[], count: number) => {
  if (scheduleDays.length === 0) return [];
  const dates: string[] = [];
  const cursor = new Date();
  for (let step = 0; step < 21 && dates.length < count; step += 1) {
    if (scheduleDays.includes(JS_DAY_TO_WEEKDAY[cursor.getDay()]))
      dates.push(toIsoDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
};

const shortDayFormatter = new Intl.DateTimeFormat("uk-UA", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

/** "вт, 25 лист." */
export const formatShortDay = (isoDate: string) =>
  shortDayFormatter.format(new Date(`${isoDate}T00:00:00`));
