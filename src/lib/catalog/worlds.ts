export type WorldId = "blocks" | "football" | "space";

export type World = {
  id: WorldId;
  title: string;
  description: string;
  available: boolean;
};

export const WORLDS: World[] = [
  {
    id: "blocks",
    title: "Блоковий світ",
    description: "Острівці з кубиків, слова — кубики, підлога — лава.",
    available: true,
  },
  {
    id: "football",
    title: "Футбольний світ",
    description: "Острівці-стадіони, м'яч і ворота.",
    available: false,
  },
  {
    id: "space",
    title: "Космос",
    description: "Планети замість острівців.",
    available: false,
  },
];

export const findWorld = (id: WorldId) =>
  WORLDS.find((world) => world.id === id);
