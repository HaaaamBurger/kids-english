import Link from "next/link";
import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  actions?: ReactNode;
};

export const PageHeader = ({ title, description, back, actions }: PageHeaderProps) => (
  <header className="mb-8">
    {back && (
      <Link
        href={back.href}
        className="mb-3 inline-block text-sm font-bold text-ink-brand hover:underline focus-visible:outline-none focus-visible:shadow-focus"
      >
        ← {back.label}
      </Link>
    )}
    <div className="flex items-start justify-between gap-6">
      <div>
        <h1 className="font-display text-4xl font-bold text-ink text-balance">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-base text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  </header>
);
