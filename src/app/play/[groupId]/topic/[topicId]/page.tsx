import { Suspense } from "react";
import { TopicCards } from "./topic-cards";

const TopicPage = () => (
  <Suspense fallback={null}>
    <TopicCards />
  </Suspense>
);

export default TopicPage;
