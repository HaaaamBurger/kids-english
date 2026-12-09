const DAY_MS = 24 * 60 * 60 * 1000;

export const dayMonthFormatter = new Intl.DateTimeFormat("uk-UA", {
  day: "numeric",
  month: "long",
});

/** Formats a "YYYY-MM-DD" date as "21 листопада" in local time. */
export const formatDueDate = (isoDate: string) =>
  dayMonthFormatter.format(new Date(`${isoDate}T00:00:00`));

/** Whole days from today to a "YYYY-MM-DD" date; negative when it has passed. */
export const daysUntil = (isoDate: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${isoDate}T00:00:00`);
  return Math.round((due.getTime() - today.getTime()) / DAY_MS);
};

export const relativeDue = (days: number) => {
  if (days < 0) return "термін минув";
  if (days === 0) return "сьогодні";
  if (days === 1) return "завтра";
  const last = days % 10;
  const lastTwo = days % 100;
  const unit =
    last === 1 && lastTwo !== 11
      ? "день"
      : last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)
        ? "дні"
        : "днів";
  return `через ${days} ${unit}`;
};
