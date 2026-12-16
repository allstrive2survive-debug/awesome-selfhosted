import { requireIdentity } from "../../cursor/identity.js";
import { json, sameSiteWrite } from "./http";

export type Person = {
  sub: string;
  email: string;
  name: string;
  stage: "production" | "preview";
};

export async function requirePerson(request: Request): Promise<Person | Response> {
  if (request.method !== "GET" && request.method !== "HEAD" && !sameSiteWrite(request)) {
    return json({ error: "This desk only accepts changes from its own page." }, 403);
  }
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    identity.headers.set("cache-control", "private, no-store");
    return identity;
  }
  if (identity.kind !== "person") {
    return json({ error: "Sign in as yourself to use this desk." }, 403);
  }
  const stage = identity.stage === "preview" ? "preview" : "production";
  return {
    sub: String(identity.sub),
    email: String(identity.email ?? ""),
    name: String(identity.name ?? ""),
    stage,
  };
}

/** Preview traffic stays in its own rows so it never mixes with the live desk. */
export function ownerKey(person: Person): string {
  return person.stage === "preview" ? `preview:${person.sub}` : person.sub;
}
