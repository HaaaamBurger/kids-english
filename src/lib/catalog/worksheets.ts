import type { Worksheet, WorksheetField } from "../worksheets";

/*
  Ready worksheets that come with the app: the teacher sends them, we put the fields on.
  Pictures live in public/worksheets, so every device sees them.
*/

let count = 0;
const field = (
  kind: WorksheetField["kind"],
  [x, y, w, h]: [number, number, number, number],
  extra: Partial<WorksheetField> = {},
): WorksheetField => ({ id: `f${++count}`, kind, x, y, w, h, ...extra });

const choice = (box: [number, number, number, number], options: string[], correct?: number, why?: string) =>
  field("choice", box, { options, correct, why });
const write = (box: [number, number, number, number], answer: string, why: string) =>
  field("write", box, { answer, why });
const open = (box: [number, number, number, number]) => field("open", box);

/** Numbers the fields the way the worksheet prints them: 2.1, 2.2… */
const exercise = (number: number, fields: WorksheetField[]) =>
  fields.map((item, index) => ({ ...item, label: `${number}.${index + 1}` }));

const presentSimpleContinuous: Worksheet = {
  id: "catalog-present-simple-continuous",
  title: "Present Simple and Present Continuous",
  topic: "Present Simple, Present Continuous",
  section: "grammar",
  level: "A1",
  description:
    "7 завдань: вибрати форму, поставити дієслово, знайти помилку, речення по картинках і відповіді на питання. 18 відповідей програма перевіряє сама, речення й відповіді на питання — ви.",
  createdAt: "2026-11-25T00:00:00.000Z",
  updatedAt: "2026-11-25T00:00:00.000Z",
  pages: [
    {
      id: "p1",
      dataUrl: "/worksheets/present-simple-continuous.webp",
      width: 1024,
      height: 1536,
      fields: [
        // 1. Choose the correct option
        ...exercise(1, [
          choice([10.2, 19.14, 4.9, 1.56], ["plays", "is playing"], 1, "Є «now» — дія зараз, тому Present Continuous: is playing."),
          choice([13.09, 22.59, 4.1, 1.56], ["reads", "is reading"]),
          choice([11.3, 26.04, 5.6, 1.56], ["play", "are playing"]),
          choice([15.43, 29.49, 6.25, 1.56], ["builds", "is building"]),
          choice([8.4, 33.01, 5.27, 1.56], ["play", "am playing"]),
          choice([15.43, 36.46, 3.7, 1.56], ["sleeps", "is sleeping"]),
        ]),
        // 2. Put the verbs in the correct form
        ...exercise(2, [
          write([55.27, 20.96, 9.18, 1.69], "play/am playing", "З «I» — play (завжди) або am playing (зараз). Без -s."),
          write([57.42, 23.57, 9.18, 1.69], "builds/is building", "She → додаємо -s: builds. Або зараз: is building."),
          write([58.4, 26.04, 8.98, 1.69], "watch/are watching", "They → без -s: watch. Або зараз: are watching."),
          write([56.93, 28.65, 8.98, 1.69], "is eating", "Є «now» → Present Continuous: is eating."),
          write([57.03, 31.18, 9.18, 1.69], "go/are going", "We → go. Або зараз: are going."),
          write([62.11, 33.79, 8.98, 1.69], "likes", "My friend = he/she → likes. «Like» не буває з -ing."),
        ]),
        // 3. Complete the sentences
        ...exercise(3, [
          write([12.7, 46.81, 9.18, 1.69], "is sleeping", "Є «now» → is sleeping."),
          write([15.33, 49.22, 8.59, 1.69], "play/are playing", "My friends = they → play. Або зараз: are playing."),
          write([9.77, 51.56, 9.47, 1.69], "draws/is drawing", "She → draws (+s). Або зараз: is drawing."),
          write([7.62, 53.91, 8.79, 1.69], "do not like", "Заперечення з I: don't like (do not like)."),
          write([9.38, 56.25, 9.86, 1.69], "build/are building", "We → build. Або зараз: are building."),
          write([9.18, 58.59, 9.28, 1.69], "does not watch/is not watching", "He → doesn't watch (does not watch). Або зараз: isn't watching."),
        ]),
        // 4. Look at the pictures and write sentences
        ...exercise(4, [
          open([56.05, 51.04, 16.8, 1.69]),
          open([83.98, 51.04, 12.5, 1.69]),
          open([60.94, 60.74, 12.01, 1.69]),
          open([83.79, 60.74, 12.5, 1.69]),
        ]),
        // 5. Find the mistake
        ...exercise(5, [
          write([35.35, 69.79, 9.77, 1.69], "She is playing football now", "Тут помилки немає: is + -ing і «now» — усе правильно."),
          write([35.35, 72.14, 9.77, 1.69], "I read a book/I am reading a book", "З «I» не додаємо -s: I read. Або: I am reading."),
          write([35.35, 74.41, 9.77, 1.69], "They are building a house/They build a house", "Після «are» потрібне -ing: are building."),
          write([35.35, 76.69, 9.77, 1.69], "She plays in the park/She is playing in the park", "She → додаємо -s: plays. Або: is playing."),
          write([35.35, 78.97, 9.77, 1.69], "We are watching TV", "We → are, не is: We are watching TV."),
          write([35.35, 80.92, 9.77, 1.69], "My brother is sleeping/My brother sleeps", "Після «is» потрібне -ing: is sleeping."),
        ]),
        // 6. Answer the questions
        ...exercise(6, [
          open([78.61, 70.31, 19.89, 1.95]),
          open([75.98, 72.72, 22.52, 1.95]),
          open([77.15, 75.07, 21.35, 1.95]),
          open([77.15, 77.41, 21.35, 1.95]),
          open([78.71, 79.82, 19.79, 1.95]),
        ]),
        // 7. Create your own sentence
        ...exercise(7, [
          open([33.98, 90.82, 36.52, 1.82]),
          open([36.43, 93.23, 34.08, 1.82]),
        ]),
      ],
    },
  ],
};

export const CATALOG_WORKSHEETS: Worksheet[] = [presentSimpleContinuous];

export const isCatalogWorksheet = (id: string) =>
  CATALOG_WORKSHEETS.some((sheet) => sheet.id === id);

/** The catalog first, then the teacher's own uploads. */
export const withCatalog = (own: Worksheet[]) => [
  ...CATALOG_WORKSHEETS,
  ...own.filter((sheet) => !isCatalogWorksheet(sheet.id)),
];
