import { NextRequest, NextResponse } from "next/server";
import { unsubscribe } from "@/lib/actions/newsletter";

export const dynamic = "force-dynamic";

/**
 * RFC 8058 one-click unsubscribe. Mail clients (Gmail, Apple Mail, …) POST
 * here when the reader uses their built-in "Unsubscribe" button; the URL comes
 * from the List-Unsubscribe header on every story email.
 */
export async function POST(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const result = await unsubscribe(token);
  return NextResponse.json({ status: result }, { status: result === "invalid" ? 400 : 200 });
}
