"use client";

import { backendRequest } from "./backend-client";
import { BACKEND_PATHS, BACKEND_PREFIX } from "./backend-config";
import type { AccountResponse, SignInProvidersResponse } from "./backend-types";

const TEACHER_SIGN_UP_ROLE = "TEACHER";

export type Credentials = { email: string; password: string };

export const fetchAccount = () => backendRequest<AccountResponse>(BACKEND_PATHS.me);

export const signInWithPassword = (credentials: Credentials) =>
  backendRequest<AccountResponse>(BACKEND_PATHS.signIn, "POST", credentials);

export const signUpTeacherAccount = (credentials: Credentials) =>
  backendRequest<AccountResponse>(BACKEND_PATHS.signUp, "POST", {
    ...credentials,
    role: TEACHER_SIGN_UP_ROLE,
  });

export const verifyEmailToken = (token: string) =>
  backendRequest<AccountResponse>(BACKEND_PATHS.verifyEmail, "POST", { token });

/** Always succeeds: the backend doesn't say whether the address has an account. */
export const resendVerificationEmail = (email: string) =>
  backendRequest<void>(BACKEND_PATHS.resendVerification, "POST", { email });

export const requestPasswordResetEmail = (email: string) =>
  backendRequest<void>(BACKEND_PATHS.passwordReset, "POST", { email });

export const confirmPasswordReset = (token: string, password: string) =>
  backendRequest<AccountResponse>(BACKEND_PATHS.passwordResetConfirm, "POST", { token, password });

/** Which extra sign-in buttons the backend can serve (Google only when it is configured there). */
export const fetchSignInProviders = () =>
  backendRequest<SignInProvidersResponse>(BACKEND_PATHS.providers);

/** The browser goes here (a full page load): the backend sends it to Google and back to the cabinet. */
export const GOOGLE_SIGN_IN_URL = `${BACKEND_PREFIX}${BACKEND_PATHS.googleStart}`;

export const logOutSession = () => backendRequest<void>(BACKEND_PATHS.logOut, "POST");
