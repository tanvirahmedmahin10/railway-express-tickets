/**
 * Validates post-auth redirect targets so crafted `?next=` or `?returnUrl=`
 * query values can never become an open redirect or loop back to auth pages.
 */
export function safeAuthRedirect(
  value: string | string[] | undefined,
  fallback: string
) {
  const target = Array.isArray(value) ? value[0] : value

  if (
    !target ||
    !target.startsWith("/") ||
    target.startsWith("//") ||
    target.startsWith("/\\")
  ) {
    return fallback
  }

  const pathname = target.split("?")[0]
  if (pathname === "/login" || pathname === "/register") {
    return fallback
  }

  return target
}

export function withNextParam(basePath: "/login" | "/register", next?: string) {
  if (!next || next === "/" || next === "/dashboard") {
    return basePath
  }

  return `${basePath}?next=${encodeURIComponent(next)}`
}
