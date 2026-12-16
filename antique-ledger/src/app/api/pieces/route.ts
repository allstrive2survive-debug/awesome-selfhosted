import { ownerKey, requirePerson } from "@/lib/guard";
import { fail, json } from "@/lib/http";
import { createPiece, listPieces, parsePiece } from "@/lib/records";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  try {
    const pieces = await listPieces(ownerKey(person));
    return json({ pieces });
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
    return json({ error: "Send the piece as JSON." }, 400);
  }
  const parsed = parsePiece(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  try {
    const piece = await createPiece(ownerKey(person), parsed.value);
    if (piece === "full") {
      return json({ error: "This desk holds 400 pieces. Remove one before adding another." }, 400);
    }
    return json({ piece }, 201);
  } catch (error) {
    return fail(error);
  }
}
