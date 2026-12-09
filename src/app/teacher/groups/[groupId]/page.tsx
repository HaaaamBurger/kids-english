import { Suspense } from "react";
import { GroupView } from "./_components/group-view";

const GroupPage = () => (
  <Suspense fallback={null}>
    <GroupView />
  </Suspense>
);

export default GroupPage;
