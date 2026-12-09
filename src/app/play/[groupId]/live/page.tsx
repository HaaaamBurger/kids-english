import { Suspense } from "react";
import { LiveAnswer } from "./live-answer";

const LiveAnswerPage = () => (
  <Suspense fallback={null}>
    <LiveAnswer />
  </Suspense>
);

export default LiveAnswerPage;
