/** Ukrainian plural: plural(1, "гра", "гри", "ігор") → "гра", plural(5, …) → "ігор". */
export const plural = (
  count: number,
  one: string,
  few: string,
  many: string,
) => {
  const last = count % 10;
  const lastTwo = count % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
};
