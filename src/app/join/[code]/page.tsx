import { Suspense } from "react";
import { DatabaseJoin } from "./database-join";
import { JoinFlow } from "./join-flow";

// With the database on, joining goes through the server and gives a personal link.
const withDatabase = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

const JoinPage = () => (
  <Suspense fallback={null}>
    {withDatabase ? <DatabaseJoin /> : <JoinFlow />}
  </Suspense>
);

export default JoinPage;
