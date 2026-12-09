import { DEFAULT_AVATAR_ID, findAvatarPreset, type BlockBuddyLook } from "@/lib/catalog/avatars";
import { cn } from "@/lib/cn";
import type { GroupAvatarChoice } from "@/lib/teacher-store";

/** Our own blocky character: a square head with block eyes and an optional top piece. */
export const BlockBuddy = ({ look, className }: { look: BlockBuddyLook; className?: string }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
    {look.hat === "crown" && <path d="M16 18 L20 6 L28 14 L32 4 L36 14 L44 6 L48 18 Z" fill="#facc15" stroke="#a16207" strokeWidth="2" strokeLinejoin="round" />}
    {look.hat === "antenna" && (
      <>
        <rect x="31" y="4" width="2" height="12" fill="#1d5fb8" />
        <circle cx="32" cy="5" r="4" fill="#fb923c" />
      </>
    )}
    {look.hat === "cap" && <path d="M14 20 Q32 2 50 20 L56 20 L56 24 L14 24 Z" fill="#7c3aed" />}
    <rect x="14" y="18" width="36" height="36" rx="6" fill={look.face} stroke="rgba(0,0,0,0.15)" strokeWidth="3" />
    <rect x="22" y="30" width="6" height="7" rx="1.5" fill={look.eyes} />
    <rect x="36" y="30" width="6" height="7" rx="1.5" fill={look.eyes} />
    <rect x="26" y="43" width="12" height="3.5" rx="1.75" fill={look.eyes} />
    {look.hat === "headphones" && (
      <>
        <path d="M12 34 Q12 10 32 10 Q52 10 52 34" fill="none" stroke="#241b33" strokeWidth="4" />
        <rect x="8" y="30" width="8" height="14" rx="3" fill="#7c3aed" />
        <rect x="48" y="30" width="8" height="14" rx="3" fill="#7c3aed" />
      </>
    )}
  </svg>
);

type GroupAvatarProps = { avatar?: GroupAvatarChoice; size?: "sm" | "md" | "lg" | "xl"; className?: string };

const SIZES = {
  sm: { box: "size-10 rounded-xl", emoji: "text-xl", buddy: "size-8" },
  md: { box: "size-14 rounded-2xl", emoji: "text-3xl", buddy: "size-11" },
  lg: { box: "size-20 rounded-[22px]", emoji: "text-5xl", buddy: "size-16" },
  xl: { box: "size-28 rounded-[28px]", emoji: "text-6xl", buddy: "size-24" },
};

/** Decorative picture of a group: a preset (emoji or blocky character) or an uploaded image. */
export const GroupAvatar = ({ avatar, size = "md", className }: GroupAvatarProps) => {
  const sizing = SIZES[size];

  if (avatar?.kind === "upload") {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- local data URL, nothing to optimise
      <img src={avatar.dataUrl} alt="" className={cn(sizing.box, "shrink-0 object-cover", className)} />
    );
  }

  const preset = findAvatarPreset(avatar?.id ?? DEFAULT_AVATAR_ID) ?? findAvatarPreset(DEFAULT_AVATAR_ID);
  if (!preset) return null;

  return (
    <span aria-hidden="true" className={cn(sizing.box, "flex shrink-0 items-center justify-center", preset.tone, className)}>
      {preset.kind === "emoji" ? (
        <span className={cn(sizing.emoji, "leading-none")}>{preset.emoji}</span>
      ) : (
        <BlockBuddy look={preset.look} className={sizing.buddy} />
      )}
    </span>
  );
};
