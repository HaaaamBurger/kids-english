"use client";

import { ParentOverview } from "../_components/overview";
import { useChild } from "../_components/parent-data";

const ParentOverviewPage = () => {
  const { child } = useChild();
  return child ? <ParentOverview child={child} /> : null;
};

export default ParentOverviewPage;
