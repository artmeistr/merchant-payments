import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Password").fill("demo-payments");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("settled");
}

test("sends visitors without a session to sign in", async ({ page, request }) => {
  await page.goto("/payments");
  await expect(page).toHaveURL(/\/login$/);
  expect((await request.get("/api/payments")).status()).toBe(401);
});

test("explains a wrong password", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Email or password is wrong")).toBeVisible();
});

test("keeps filters in the URL", async ({ page }) => {
  await signIn(page);
  await page.goto("/payments");
  await page.getByLabel("Status").selectOption("failed");
  await expect(page).toHaveURL(/status=failed/);
  await page.getByRole("searchbox").fill("marta");
  await expect(page).toHaveURL(/q=marta/);
  const count = await page.getByRole("status").first().textContent();
  await page.reload();
  await expect(page.getByRole("status").first()).toHaveText(count ?? "");
  await expect(page.getByRole("searchbox")).toHaveValue("marta");
  await page.getByRole("searchbox").fill("nobody at all");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByRole("searchbox")).toHaveValue("");
});

test("refunds part of a payment", async ({ page }) => {
  await signIn(page);
  await page.goto("/payments?status=succeeded&sort=amount");
  await page.getByRole("table").getByRole("link").first().click();
  await page.getByRole("button", { name: "Refund payment" }).click();
  await page.getByLabel(/Amount in/).fill("999999");
  await page.getByRole("button", { name: "Refund", exact: true }).click();
  await expect(page.getByText("more than what is left")).toBeVisible();
  await page.getByLabel(/Amount in/).fill("1.50");
  await page.getByRole("button", { name: "Refund", exact: true }).click();
  await expect(page.getByText("Refund sent.")).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
});
