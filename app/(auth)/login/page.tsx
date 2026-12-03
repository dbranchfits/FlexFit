import Link from "next/link";
import { login } from "@/app/actions";
import { ActionForm, Submit } from "@/components/form";
import { Field } from "@/components/ui";

export const metadata = { title: "Log in" };

export default function Login() {
  return (
    <>
      <h1 className="text-xl font-semibold">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-500">Log in to your gym&apos;s desk.</p>
      <ActionForm action={login} className="mt-6 space-y-4">
        <Field label="Email"><input name="email" type="email" required className="input" autoComplete="email" /></Field>
        <Field label="Password"><input name="password" type="password" required className="input" autoComplete="current-password" /></Field>
        <Submit className="btn-primary w-full">Log in</Submit>
      </ActionForm>
      <div className="mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
        Demo gym: <b>owner@demo.gym</b> / <b>demo1234</b>
      </div>
      <p className="mt-6 text-center text-sm text-slate-500">New here? <Link href="/signup" className="font-medium text-brand-700">Start a free trial</Link></p>
    </>
  );
}
