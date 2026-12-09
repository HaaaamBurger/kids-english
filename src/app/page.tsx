import { redirect } from "next/navigation";

// The "Хто ти?" start screen comes later; for now the teacher cabinet is the entry point.
const HomePage = () => redirect("/teacher");

export default HomePage;
