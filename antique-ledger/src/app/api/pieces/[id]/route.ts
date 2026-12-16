import { ownerKey, requirePerson } from "@/lib/guard";
import { fail, json } from "@/lib/http";
import { deletePiece, isUuid, parsePiece, updatePiece } from "@/lib/records";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  const { id } = await context.params;
  if (!isUuid(id)) return json({ error: "That piece is not on this desk." }, 404);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Send the piece as JSON." }, 400);
  }
  const parsed = parsePiece(body);
  if (!parsed.ok) return json({ error: parsed.error }, 400);
  try {
    const piece = await updatePiece(ownerKey(person), id, parsed.value);
    if (!piece) return json({ error: "That piece is not on this desk." }, 404);
    return json({ piece });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  const { id } = await context.params;
  if (!isUuid(id)) return json({ error: "That piece is not on this desk." }, 404);
  try {
    const removed = await deletePiece(ownerKey(person), id);
    if (!removed) return json({ error: "That piece is not on this desk." }, 404);
    return new Response(null, { status: 204, headers: { "cache-control": "private, no-store" } });
  } catch (error) {
    return fail(error);
  }
}
