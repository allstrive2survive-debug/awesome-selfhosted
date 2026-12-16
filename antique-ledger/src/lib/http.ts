export function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export function sameSiteWrite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (site) return false;
  const origin = request.headers.get("origin");
  return Boolean(origin && origin !== "null");
}

export function fail(error: unknown): Response {
  const code =
    typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  console.error("desk request failed", code);
  return json({ error: "The desk could not complete that. Try again." }, 500);
}
