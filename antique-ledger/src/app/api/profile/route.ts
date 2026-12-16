import { ownerKey, requirePerson } from "@/lib/guard";
import { fail, json } from "@/lib/http";
import { parseProfile, readProfile, saveProfile } from "@/lib/records";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  try {
    const profile = await readProfile(ownerKey(person));
    return json({
      viewer: { name: person.name },
      profile,
    });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Send the identification as JSON." }, 400);
  }
  const parsed = parseProfile(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  try {
    const profile = await saveProfile(ownerKey(person), parsed.value);
    return json({ profile });
  } catch (error) {
    return fail(error);
  }
}
