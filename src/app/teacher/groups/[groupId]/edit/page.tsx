import { Suspense } from "react";
import { EditGroupForm } from "./edit-group-form";

const EditGroupPage = () => (
  <Suspense fallback={null}>
    <EditGroupForm />
  </Suspense>
);

export default EditGroupPage;
