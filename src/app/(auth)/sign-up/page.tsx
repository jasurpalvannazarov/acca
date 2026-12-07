import { redirect } from "next/navigation";
import { SignUpForm } from "@/features/auth/components/SignUpForm";
import { isSignUpOpen } from "@/features/auth/service";

export default async function SignUpPage(): Promise<React.JSX.Element> {
  if (!(await isSignUpOpen())) redirect("/sign-in");
  return <SignUpForm />;
}
