/** One colour per group, in the order groups were added; the home banners use the same ones. */
export const GROUP_COLORS = [
  {
    block: "bg-brand-50 border-brand-200",
    head: "bg-brand-100 text-brand-800",
    banner: "bg-brand-50 border-brand-100 hover:border-brand-300",
    bar: "bg-brand-500",
  },
  {
    block: "bg-sky-50 border-sky-200",
    head: "bg-sky-100 text-sky-800",
    banner: "bg-sky-50 border-sky-100 hover:border-sky-300",
    bar: "bg-sky-500",
  },
  {
    block: "bg-pink-50 border-pink-200",
    head: "bg-pink-100 text-pink-800",
    banner: "bg-pink-50 border-pink-100 hover:border-pink-300",
    bar: "bg-pink-500",
  },
  {
    block: "bg-lime-50 border-lime-300",
    head: "bg-lime-100 text-lime-800",
    banner: "bg-lime-50 border-lime-200 hover:border-lime-400",
    bar: "bg-lime-500",
  },
  {
    block: "bg-orange-50 border-orange-200",
    head: "bg-orange-100 text-orange-800",
    banner: "bg-orange-50 border-orange-100 hover:border-orange-300",
    bar: "bg-orange-500",
  },
  {
    block: "bg-teal-50 border-teal-200",
    head: "bg-teal-100 text-teal-800",
    banner: "bg-teal-50 border-teal-100 hover:border-teal-300",
    bar: "bg-teal-500",
  },
];

export type GroupColor = (typeof GROUP_COLORS)[number];
