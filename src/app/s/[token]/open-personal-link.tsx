"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WorldBackdrop } from "@/components/world-backdrop";
import { reloadSession } from "@/lib/auth-session";
import { BackendError } from "@/lib/backend/backend-client";
import { BACKEND_ERROR_CODES } from "@/lib/backend/backend-config";
import { claimPersonalLink } from "@/lib/backend/enrollment-api";

/** /s/<token>: ties this device to the child and opens their world. */
export const OpenPersonalLink = () => {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let cancelled = false;
    const open = async () => {
      try {
        const { groupId } = await claimPersonalLink(token);
        await reloadSession();
        if (!cancelled) router.replace(`/play/${groupId}`);
      } catch (error) {
        if (!cancelled) setProblem(claimErrorMessage(error));
      }
    };
    void open();
    return () => {
      cancelled = true;
    };
  }, [token, router]);

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <WorldBackdrop />
      <div className="w-full max-w-xl rounded-[36px] bg-surface-card/95 p-8 text-center">
        {problem ? (
          <>
            <h1 className="font-display text-3xl font-bold text-ink">Ой! 🤔</h1>
            <p role="alert" className="mt-3 text-lg text-ink">
              {problem}
            </p>
          </>
        ) : (
          <p role="status" className="font-display text-2xl font-bold text-ink">
            Відкриваю твій світ…
          </p>
        )}
      </div>
    </main>
  );
};

const CLAIM_ERRORS_BY_CODE: Record<string, string> = {
  [BACKEND_ERROR_CODES.linkNotFound]: "Це посилання вже не працює. Попроси у вчительки нове.",
  [BACKEND_ERROR_CODES.accountSignedIn]:
    "У цьому браузері увійшла вчителька. Відкрийте посилання дитини в іншому браузері або в режимі інкогніто.",
};

const CLAIM_FALLBACK_ERROR = "Не вийшло відкрити посилання. Перевір інтернет і спробуй ще раз.";

const claimErrorMessage = (error: unknown) =>
  error instanceof BackendError
    ? (CLAIM_ERRORS_BY_CODE[error.code] ?? CLAIM_FALLBACK_ERROR)
    : CLAIM_FALLBACK_ERROR;
