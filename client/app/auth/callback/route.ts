import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  // If no code, redirect to login
  if (!code) return NextResponse.redirect(new URL("/login", request.url));

  // Back to the chat the guest came from. Only simple paths on this site are allowed.
  const saved =
    request.cookies.get("next")?.value || requestUrl.searchParams.get("next") || "";
  const next = /^\/[a-z0-9-]+$/.test(saved) ? saved : "/dashboard";

  const response = NextResponse.redirect(new URL(next, request.url));

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: any) {
          request.cookies.set({ name, value, ...options });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: any) {
          request.cookies.set({ name, value: "", ...options });
          response.cookies.set({ name, value: "", ...options });
        },
      },
    }
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/login", request.url));

  // Create the database user for Google signups too
  const email = data.user?.email;
  if (email) {
    await fetch(new URL("/add-user", request.url), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch((e) => console.error("add-user failed:", e));
  }

  response.cookies.delete("next");
  return response;
}