"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { verifyEmailAndSignIn } from "@/lib/auth-session";
import { ACCOUNT_ROUTES, TOKEN_PARAM } from "../_components/account.constants";

/** Uses the link's token once (it works only once, and React may run effects twice) and opens the cabinet. */
export const useEmailVerification = () => {
  const token = useSearchParams().get(TOKEN_PARAM) ?? "";
  const router = useRouter();
  const startedRef = useRef(false);
  const [hasFailed, setHasFailed] = useState(!token);

  useEffect(() => {
    if (!token || startedRef.current) return;
    startedRef.current = true;
    verifyEmailAndSignIn(token)
      .then(() => router.replace(ACCOUNT_ROUTES.cabinet))
      .catch(() => setHasFailed(true));
  }, [token, router]);

  return { hasFailed };
};
