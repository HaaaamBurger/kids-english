import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type AccountCardProps = { icon: LucideIcon; title: string; children: ReactNode };

export const AccountCard = ({ icon: Icon, title, children }: AccountCardProps) => (
  <section aria-labelledby="account-heading" className="rounded-card border-2 border-line bg-surface-card p-8">
    <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
      <Icon aria-hidden="true" className="size-7" strokeWidth={2.25} />
    </span>
    <h1 id="account-heading" className="mt-4 font-display text-3xl font-bold text-ink">
      {title}
    </h1>
    {children}
  </section>
);
