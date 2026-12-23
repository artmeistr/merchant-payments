import { NextResponse, type NextRequest } from "next/server";
import { toCsv } from "@/lib/csv";
import { filterPayments, parseQuery } from "@/lib/payments";
import { getSession } from "@/server/session";
import { listPayments } from "@/server/store";

/** Exports every payment that matches the filters, not just the visible page. */
export async function GET(request: NextRequest) {
  if (!(await getSession())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const csv = toCsv(filterPayments(await listPayments(), parseQuery(request.nextUrl.searchParams)));
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="payments.csv"',
    },
  });
}
