"use client";

import { renewPersonalLink } from "./backend/enrollment-api";
import { setStudentLinkToken } from "./teacher-store";

export const personalLinkFor = (linkToken: string) =>
  `${window.location.origin}/s/${linkToken}`;

/**
 * Makes a new personal link for a child. The old link stops working and every device that
 * used it is signed out of the child's world, so a lost or shared link can be "changed".
 */
export const renewStudentLink = async (studentId: string) => {
  const { linkToken } = await renewPersonalLink(studentId);
  setStudentLinkToken(studentId, linkToken);
  return linkToken;
};
