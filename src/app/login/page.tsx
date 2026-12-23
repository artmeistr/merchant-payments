import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { DEMO_USER } from "@/lib/demo-user";
import { getSession } from "@/server/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return (
    <main className="login">
      <h1>Tidewater Payments</h1>
      <p className="muted">Sign in to see payments and send refunds.</p>
      <LoginForm />
      <p className="demo-note">
        This is a demo with made-up data. Sign in with <b>{DEMO_USER.email}</b> and <b>{DEMO_USER.password}</b>.
      </p>
    </main>
  );
}
