/*
  Group pictures. Emoji are rendered by the device's own emoji font; the blocky
  characters are our own drawings (no Roblox or Minecraft characters: those are trademarks).
*/

export type BlockBuddyLook = {
  face: string;
  eyes: string;
  /** Optional top piece drawn above the head. */
  hat?: "crown" | "cap" | "antenna" | "headphones";
};

export type AvatarPreset =
  | { id: string; kind: "emoji"; label: string; emoji: string; tone: string }
  | {
      id: string;
      kind: "block";
      label: string;
      look: BlockBuddyLook;
      tone: string;
    };

export type AvatarCategory = {
  id: string;
  title: string;
  presets: AvatarPreset[];
};

export const AVATAR_CATEGORIES: AvatarCategory[] = [
  {
    id: "blocks",
    title: "Блокові герої",
    presets: [
      {
        id: "block-kubik",
        kind: "block",
        label: "Кубик",
        look: { face: "#c6ec7a", eyes: "#241b33" },
        tone: "bg-brand-100",
      },
      {
        id: "block-korol",
        kind: "block",
        label: "Король Блок",
        look: { face: "#fdba74", eyes: "#241b33", hat: "crown" },
        tone: "bg-lime-200",
      },
      {
        id: "block-robo",
        kind: "block",
        label: "Робокуб",
        look: { face: "#bfdbfe", eyes: "#1d5fb8", hat: "antenna" },
        tone: "bg-pink-100",
      },
      {
        id: "block-dj",
        kind: "block",
        label: "Діджей",
        look: { face: "#f4c0d1", eyes: "#241b33", hat: "headphones" },
        tone: "bg-sky-100",
      },
      {
        id: "block-gravec",
        kind: "block",
        label: "Гравець",
        look: { face: "#c4b5fd", eyes: "#241b33", hat: "cap" },
        tone: "bg-mint-100",
      },
    ],
  },
  {
    id: "animals",
    title: "Тваринки",
    presets: [
      {
        id: "fox",
        kind: "emoji",
        label: "Лисичка",
        emoji: "🦊",
        tone: "bg-peach-100",
      },
      {
        id: "panda",
        kind: "emoji",
        label: "Панда",
        emoji: "🐼",
        tone: "bg-mint-100",
      },
      {
        id: "koala",
        kind: "emoji",
        label: "Коала",
        emoji: "🐨",
        tone: "bg-sky-100",
      },
      {
        id: "lion",
        kind: "emoji",
        label: "Левеня",
        emoji: "🦁",
        tone: "bg-lime-200",
      },
      {
        id: "frog",
        kind: "emoji",
        label: "Жабка",
        emoji: "🐸",
        tone: "bg-pink-100",
      },
      {
        id: "penguin",
        kind: "emoji",
        label: "Пінгвін",
        emoji: "🐧",
        tone: "bg-brand-100",
      },
      {
        id: "unicorn",
        kind: "emoji",
        label: "Єдиноріг",
        emoji: "🦄",
        tone: "bg-sky-100",
      },
      {
        id: "cat",
        kind: "emoji",
        label: "Котик",
        emoji: "🐱",
        tone: "bg-peach-100",
      },
    ],
  },
  {
    id: "football",
    title: "Футбол",
    presets: [
      {
        id: "ball",
        kind: "emoji",
        label: "М'яч",
        emoji: "⚽",
        tone: "bg-lime-200",
      },
      {
        id: "goal",
        kind: "emoji",
        label: "Ворота",
        emoji: "🥅",
        tone: "bg-mint-100",
      },
      {
        id: "cup",
        kind: "emoji",
        label: "Кубок",
        emoji: "🏆",
        tone: "bg-brand-100",
      },
      {
        id: "boot",
        kind: "emoji",
        label: "Бутса",
        emoji: "👟",
        tone: "bg-sky-100",
      },
      {
        id: "stadium",
        kind: "emoji",
        label: "Стадіон",
        emoji: "🏟️",
        tone: "bg-pink-100",
      },
    ],
  },
  {
    id: "space",
    title: "Космос",
    presets: [
      {
        id: "rocket",
        kind: "emoji",
        label: "Ракета",
        emoji: "🚀",
        tone: "bg-brand-100",
      },
      {
        id: "planet",
        kind: "emoji",
        label: "Планета",
        emoji: "🪐",
        tone: "bg-peach-100",
      },
      {
        id: "alien",
        kind: "emoji",
        label: "Прибулець",
        emoji: "👽",
        tone: "bg-lime-200",
      },
      {
        id: "star",
        kind: "emoji",
        label: "Зірка",
        emoji: "⭐",
        tone: "bg-sky-100",
      },
    ],
  },
];

export const ALL_AVATAR_PRESETS = AVATAR_CATEGORIES.flatMap(
  (category) => category.presets,
);

export const DEFAULT_AVATAR_ID = "block-kubik";

export const findAvatarPreset = (id: string) =>
  ALL_AVATAR_PRESETS.find((preset) => preset.id === id);

/** Children choose from our own block heroes and the animals. */
export const STUDENT_AVATAR_PRESETS = AVATAR_CATEGORIES.filter(
  (category) => category.id === "blocks" || category.id === "animals",
).flatMap((category) => category.presets);
