"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { DEMO_USER } from "@/lib/demo-user";
import { parseMoney } from "@/lib/money";
import { endSession, requireSession, startSession } from "./session";
import { refundPayment } from "./store";

export interface FormState {
  error?: string;
  success?: string;
}

const loginSchema = z.object({ email: z.string(), password: z.string() });

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const input = loginSchema.safeParse(Object.fromEntries(form));
  if (!input.success || input.data.email !== DEMO_USER.email || input.data.password !== DEMO_USER.password) {
    return { error: "Email or password is wrong. Use the demo details shown below." };
  }
  await startSession(input.data.email);
  redirect("/");
}

export async function logout() {
  await endSession();
  redirect("/login");
}

export async function refund(id: string, _: FormState, form: FormData): Promise<FormState> {
  await requireSession();
  const amount = parseMoney(String(form.get("amount") ?? ""));
  if (amount === null) return { error: "Enter an amount like 25 or 25.50." };
  const result = await refundPayment(id, amount);
  if (!result.ok) return { error: result.error };
  revalidatePath("/", "layout");
  return { success: "Refund sent." };
}
