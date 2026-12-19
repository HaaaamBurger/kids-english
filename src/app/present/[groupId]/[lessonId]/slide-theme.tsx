"use client";

import { createContext, useContext } from "react";

/** Whether the slides wear the holiday look; without a holiday they follow the brandbook's posters. */
const FestiveContext = createContext(false);

export const FestiveProvider = FestiveContext.Provider;

export const useIsFestive = () => useContext(FestiveContext);
