"use client";

import { useEffect, useState } from "react";
import { fetchSignInProviders } from "@/lib/backend/auth-api";

/** Asks the backend once whether Google sign-in is on; until it answers, the button stays hidden. */
export const useIsGoogleEnabled = () => {
  const [isGoogleEnabled, setIsGoogleEnabled] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    fetchSignInProviders()
      .then((providers) => {
        if (!isCancelled) setIsGoogleEnabled(providers.google);
      })
      .catch(() => undefined);
    return () => {
      isCancelled = true;
    };
  }, []);

  return isGoogleEnabled;
};
