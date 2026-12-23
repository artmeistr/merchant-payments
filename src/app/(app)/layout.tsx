import type { ReactNode } from "react";
import { Nav } from "@/components/nav";
import { logout } from "@/server/actions";
import { requireSession } from "@/server/session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await requireSession();
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="topbar">
        <strong>Tidewater</strong>
        <Nav />
        <form action={logout}>
          <span className="who">{session.email}</span>
          <button className="link">Sign out</button>
        </form>
      </header>
      <main id="main">{children}</main>
    </>
  );
}
