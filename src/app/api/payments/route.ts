import { NextResponse, type NextRequest } from "next/server";
import { filterPayments, paginate, parseQuery } from "@/lib/payments";
import { getSession } from "@/server/session";
import { listPayments } from "@/server/store";

export async function GET(request: NextRequest) {
  if (!(await getSession())) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const query = parseQuery(request.nextUrl.searchParams);
  return NextResponse.json(paginate(filterPayments(await listPayments(), query), query.page));
}
