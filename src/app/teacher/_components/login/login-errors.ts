import { BackendError } from "@/lib/backend/backend-client";
import {
  EMAIL_PATTERN,
  LOGIN_ERRORS,
  LOGIN_ERRORS_BY_CODE,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "./login.constants";

export const findEmailError = (email: string) =>
  EMAIL_PATTERN.test(email) ? "" : LOGIN_ERRORS.invalidEmail;

export const findCredentialsError = (email: string, password: string) => {
  const emailError = findEmailError(email);
  if (emailError) return emailError;
  const isPasswordLengthValid =
    password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH;
  return isPasswordLengthValid ? "" : LOGIN_ERRORS.shortPassword;
};

export const loginErrorMessage = (error: unknown) =>
  error instanceof BackendError
    ? (LOGIN_ERRORS_BY_CODE[error.code] ?? LOGIN_ERRORS.fallback)
    : LOGIN_ERRORS.fallback;
