"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WorldBackdrop } from "@/components/world-backdrop";
import { childAccessToken, reloadChild } from "@/lib/auth-session";

/** /s/<token>: ties this device to the child and opens their world. */
export const OpenPersonalLink = () => {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let cancelled = false;
    const open = async () => {
      try {
        const access = await childAccessToken();
        const response = await fetch("/api/claim", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${access}`,
          },
          body: JSON.stringify({ token }),
        });
        const data: unknown = await response.json().catch(() => null);
        const result =
          data && typeof data === "object"
            ? (data as Record<string, unknown>)
            : {};
        if (!response.ok || typeof result.groupId !== "string") {
          if (!cancelled)
            setProblem(
              typeof result.error === "string"
                ? result.error
                : "Не вийшло відкрити посилання.",
            );
          return;
        }
        await reloadChild();
        if (!cancelled) router.replace(`/play/${result.groupId}`);
      } catch (error) {
        if (cancelled) return;
        setProblem(
          error instanceof Error && error.message === "teacher-signed-in"
            ? "У цьому браузері увійшла вчителька. Відкрийте посилання дитини в іншому браузері або в режимі інкогніто."
            : "Не вийшло відкрити посилання. Перевір інтернет і спробуй ще раз.",
        );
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
