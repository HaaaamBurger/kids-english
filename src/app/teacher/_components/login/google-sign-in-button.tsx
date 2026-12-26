"use client";

import { GOOGLE_SIGN_IN_URL } from "@/lib/backend/auth-api";
import { LOGIN_TEXTS } from "./login.constants";
import { useIsGoogleEnabled } from "./use-sign-in-providers";

/** Google's "G", in Google's own colours (its sign-in branding rules ask for them). */
const GoogleMark = () => (
  <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9.1h12.4c-.5 2.9-2.2 5.3-4.6 7l7.4 5.7c4.3-4 6.9-9.9 6.9-17.2z" />
    <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
  </svg>
);

/** Goes through the backend to Google and back; nothing when the backend has no Google client. */
export const GoogleSignInButton = () => {
  if (!useIsGoogleEnabled()) return null;

  return (
    <div className="mt-4 flex flex-col items-center gap-4">
      <a
        href={GOOGLE_SIGN_IN_URL}
        className="inline-flex w-full items-center justify-center gap-3 rounded-full border-2 border-line bg-surface-card px-5 py-3 font-bold text-ink transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:shadow-focus"
      >
        <GoogleMark />
        {LOGIN_TEXTS.google}
      </a>
      <p className="flex w-full items-center gap-3 text-sm text-ink-subtle before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {LOGIN_TEXTS.divider}
      </p>
    </div>
  );
};
