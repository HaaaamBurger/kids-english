import { Suspense } from "react";
import { DatabaseJoin } from "./database-join";

/** A new child joins the group with its invite code and gets a personal link. */
const JoinPage = () => (
  <Suspense fallback={null}>
    <DatabaseJoin />
  </Suspense>
);

export default JoinPage;
