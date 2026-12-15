import { redirect } from "next/navigation";
import { OwnNameForm } from "@/features/auth/components/OwnNameForm";
import { requirePageUser } from "@/lib/auth";

/** FEAT-14: a student's first step — their name, which the admin does not set. */
export default async function WelcomePage(): Promise<React.JSX.Element> {
  const user = await requirePageUser();
  if (user.name.trim()) redirect("/dashboard");
  return <OwnNameForm />;
}
