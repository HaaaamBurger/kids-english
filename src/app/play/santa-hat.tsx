import { cn } from "@/lib/cn";

/** A blocky red Santa hat with a white brim and pompom, to sit on a corner of a card. */
export const SantaHat = ({ className }: { className?: string }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 72 52"
    className={cn("pointer-events-none", className)}
  >
    <g stroke="rgb(0 0 0 / 0.12)" strokeWidth="2">
      <rect x="44" y="6" width="14" height="10" rx="2" fill="#e23d3d" />
      <rect x="26" y="10" width="24" height="10" rx="2" fill="#e23d3d" />
      <rect x="14" y="18" width="40" height="12" rx="2" fill="#e23d3d" />
      <rect x="6" y="28" width="54" height="10" rx="2" fill="#d63434" />
      <rect x="56" y="2" width="14" height="14" rx="4" fill="#fbfbff" />
      <rect x="2" y="36" width="62" height="14" rx="6" fill="#fbfbff" />
    </g>
  </svg>
);
