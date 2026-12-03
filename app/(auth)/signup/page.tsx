import Link from "next/link";
import { signup } from "@/app/actions";
import { ActionForm, Submit } from "@/components/form";
import { Field } from "@/components/ui";

export const metadata = { title: "Start your free trial" };

export default function Signup() {
  return (
    <>
      <h1 className="text-xl font-semibold">Start your free trial</h1>
      <p className="mt-1 text-sm text-slate-500">Set up your business in under a minute.</p>
      <ActionForm action={signup} className="mt-6 space-y-4">
        <Field label="I run a">
          <select name="kind" className="input"><option value="GYM">Gym or studio</option><option value="TRAINER">Personal training business</option></select>
        </Field>
        <Field label="Business name"><input name="business" required className="input" placeholder="Iron Valley Fitness" /></Field>
        <Field label="Your name"><input name="name" required className="input" autoComplete="name" /></Field>
        <Field label="Email"><input name="email" type="email" required className="input" autoComplete="email" /></Field>
        <Field label="Password"><input name="password" type="password" required minLength={8} className="input" autoComplete="new-password" /></Field>
        <Submit className="btn-primary w-full">Create my account</Submit>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="font-medium text-brand-700">Log in</Link></p>
    </>
  );
}
