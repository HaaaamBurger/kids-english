/*
  Which legendaries a child has already seen announced, so the golden popup shows once.
  Kept in this browser only: losing it just means the popup shows again.
*/

const keyFor = (studentId: string) =>
  `kids-english.seen-legendaries.${studentId}`;

export const readSeenLegendaries = (studentId: string): string[] => {
  try {
    const raw = window.localStorage.getItem(keyFor(studentId));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
};

export const markLegendariesSeen = (studentId: string, awardIds: string[]) => {
  try {
    const seen = new Set([...readSeenLegendaries(studentId), ...awardIds]);
    window.localStorage.setItem(keyFor(studentId), JSON.stringify([...seen]));
  } catch {
    // Storage blocked: the popup will simply show again next time.
  }
};
