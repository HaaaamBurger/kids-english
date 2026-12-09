/*
  Side grips that turn the game frame into a handheld console: a stick and a cross pad on the left,
  four round buttons and a stick on the right. Decorative only; shown on wide screens.
*/

const GRIP = "hidden w-32 shrink-0 flex-col items-center justify-around border-4 border-b-[14px] border-brand-950 py-10 lg:flex";

const Stick = () => (
  <span className="flex size-16 items-center justify-center rounded-full bg-ink/80 shadow-[inset_0_-4px_0_rgb(0_0_0/0.4)]">
    <span className="size-11 rounded-full border-4 border-ink bg-[#3b3054] shadow-[inset_0_3px_0_rgb(255_255_255/0.15)]" />
  </span>
);

const CrossPad = () => (
  <span className="relative block size-20">
    <span className="absolute inset-x-0 top-1/2 h-7 -translate-y-1/2 rounded-[6px] bg-ink shadow-[inset_0_-4px_0_rgb(0_0_0/0.45)]" />
    <span className="absolute inset-y-0 left-1/2 w-7 -translate-x-1/2 rounded-[6px] bg-ink shadow-[inset_0_-4px_0_rgb(0_0_0/0.45)]" />
    <span className="absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3b3054]" />
  </span>
);

const ROUND_BUTTONS = [
  { spot: "top-0 left-1/2 -translate-x-1/2", color: "bg-[#facc15]" },
  { spot: "top-1/2 left-0 -translate-y-1/2", color: "bg-[#60a5fa]" },
  { spot: "top-1/2 right-0 -translate-y-1/2", color: "bg-[#ef4444]" },
  { spot: "bottom-0 left-1/2 -translate-x-1/2", color: "bg-[#84cc16]" },
];

const RoundButtons = () => (
  <span className="relative block size-24">
    {ROUND_BUTTONS.map((button) => (
      <span
        key={button.spot}
        className={`absolute ${button.spot} size-8 rounded-full border-2 border-ink/40 ${button.color} shadow-[inset_0_-4px_0_rgb(0_0_0/0.25)]`}
      />
    ))}
  </span>
);

export const LeftGrip = () => (
  <div aria-hidden="true" className={`${GRIP} -mr-8 rounded-l-[56px] bg-[#7dd3fc] pr-8`}>
    <Stick />
    <CrossPad />
    <span className="h-2 w-8 rounded-full bg-ink/60" />
  </div>
);

export const RightGrip = () => (
  <div aria-hidden="true" className={`${GRIP} -ml-8 rounded-r-[56px] bg-[#fda4af] pl-8`}>
    <RoundButtons />
    <Stick />
    <span className="size-6 rounded-full border-2 border-ink/50 bg-white/70" />
  </div>
);
