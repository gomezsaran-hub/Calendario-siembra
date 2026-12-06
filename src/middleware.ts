import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { updateSession } from "./lib/supabase/middleware";

const handleI18nRouting = createMiddleware(routing);

function getLocalizedPath(pathname: string) {
  const segments = pathname.split("/").filter(Boolean);
  const locale = routing.locales.find((item) => item === segments[0]);
  return {
    locale: locale ?? routing.defaultLocale,
    path: locale ? segments.slice(1).join("/") : segments.join("/"),
  };
}

function copyCookies(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) {
    to.cookies.set(cookie);
  }
  return to;
}

export async function middleware(request: NextRequest) {
  const session = await updateSession(request);
  const pathname = request.nextUrl.pathname;
  const { locale, path } = getLocalizedPath(pathname);
  const authRoute = path === "auth" || path.startsWith("auth/");
  const protectedRoute =
    path === "comunidad/nueva" ||
    path.startsWith("comunidad/nueva/") ||
    path === "perfil" ||
    path === "calendario/personal" ||
    path === "admin" ||
    path.startsWith("admin/") ||
    path === "plantas/proponer" ||
    path === "moderacion" ||
    path.startsWith("moderacion/");

  let response = authRoute
    ? NextResponse.next({ request })
    : handleI18nRouting(request);

  if (protectedRoute && !session.user) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
    response = NextResponse.redirect(loginUrl);
  } else if (
    (path === "admin" || path.startsWith("admin/")) &&
    session.role !== "admin"
  ) {
    response = NextResponse.redirect(new URL(`/${locale}`, request.url));
  } else if (
    (path === "moderacion" || path.startsWith("moderacion/")) &&
    session.role !== "moderator" &&
    session.role !== "admin"
  ) {
    response = NextResponse.redirect(new URL(`/${locale}`, request.url));
  }

  return copyCookies(session.response, response);
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
