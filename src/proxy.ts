import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { blogLocale, LOCALE_HEADER } from "@/i18n/locales";

/** Refreshes the Supabase session cookie before any page renders — server components
 * can read cookies but not write them, so an expired token would otherwise stick. */
export async function proxy(request: NextRequest) {
  // Supabase falls back to the Site URL when a redirect isn't on its allow list, so a sign-in
  // code can land on any page. Hand it to the callback instead of dropping it.
  const { pathname, searchParams } = request.nextUrl;
  if (searchParams.has("code") && pathname !== "/auth/callback" && !pathname.startsWith("/api/")) {
    const callback = request.nextUrl.clone();
    callback.pathname = "/auth/callback";
    return NextResponse.redirect(callback);
  }

  // "/uk/blog/x" is "/blog/x" rendered in Ukrainian.
  const blog = blogLocale(pathname);
  if (blog) request.headers.set(LOCALE_HEADER, blog.locale);
  else request.headers.delete(LOCALE_HEADER);
  const target = request.nextUrl.clone();
  if (blog) target.pathname = blog.path;
  const respond = () =>
    target.pathname === pathname ? NextResponse.next({ request }) : NextResponse.rewrite(target, { request });

  let response = respond();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = respond();
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  // Not the iOS API (bearer tokens, no cookies), Apple's billing notifications (no session, and never redirected), or
  // static files.
  matcher: ["/((?!_next/static|_next/image|images/|api/v1/|api/billing/|favicon.ico|.*\\.(?:webp|png|jpg|svg|ico)$).*)"],
};
