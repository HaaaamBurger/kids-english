import { Suspense } from "react";
import { StudentProfile } from "./student-profile";

const ProfilePage = () => (
  <Suspense fallback={null}>
    <StudentProfile />
  </Suspense>
);

export default ProfilePage;
