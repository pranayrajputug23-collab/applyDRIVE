import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/dashboard";
  }
  return value;
}

export async function GET(request: NextRequest) {
  const { next: nextParam, code } = Object.fromEntries(request.nextUrl.searchParams.entries());
  const destination = new URL(safeNextPath(nextParam ?? null), request.nextUrl.origin);

  if (!code) {
    destination.pathname = "/login";
    destination.search = "?authError=callback";
    return NextResponse.redirect(destination);
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return NextResponse.redirect(destination);
  } catch {
    const login = new URL("/login?authError=callback", request.nextUrl.origin);
    return NextResponse.redirect(login);
  }
}
