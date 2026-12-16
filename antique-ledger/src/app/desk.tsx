"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Profile = {
  legalName: string;
  preferredName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
  idType: string;
  idNumber: string;
  idIssuer: string;
  idExpires: string;
  notes: string;
  updatedAt: string | null;
};

type Piece = {
  id: string;
  title: string;
  category: string;
  era: string;
  maker: string;
  materials: string;
  condition: string;
  provenance: string;
  estimatedValueCents: number | null;
  acquiredOn: string;
  location: string;
  notes: string;
  updatedAt: string | null;
};

type PieceDraft = {
  title: string;
  category: string;
  era: string;
  maker: string;
  materials: string;
  condition: string;
  provenance: string;
  estimatedValue: string;
  acquiredOn: string;
  location: string;
  notes: string;
};

const EMPTY_PROFILE: Profile = {
  legalName: "",
  preferredName: "",
  phone: "",
  email: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  region: "",
  postalCode: "",
  country: "",
  idType: "",
  idNumber: "",
  idIssuer: "",
  idExpires: "",
  notes: "",
  updatedAt: null,
};

const EMPTY_DRAFT: PieceDraft = {
  title: "",
  category: "",
  era: "",
  maker: "",
  materials: "",
  condition: "",
  provenance: "",
  estimatedValue: "",
  acquiredOn: "",
  location: "",
  notes: "",
};

const ID_TYPES = [
  ["", "Choose a type"],
  ["drivers-license", "Driver license"],
  ["state-id", "State ID"],
  ["passport", "Passport"],
  ["collector-number", "Collector number"],
  ["other", "Other"],
] as const;

const CATEGORIES = [
  ["", "Category"],
  ["furniture", "Furniture"],
  ["ceramics", "Ceramics"],
  ["silver", "Silver"],
  ["jewelry", "Jewelry"],
  ["art", "Art"],
  ["textiles", "Textiles"],
  ["clocks", "Clocks"],
  ["books", "Books"],
  ["glass", "Glass"],
  ["other", "Other"],
] as const;

const CONDITIONS = [
  ["", "Condition"],
  ["excellent", "Excellent"],
  ["good", "Good"],
  ["fair", "Fair"],
  ["poor", "Poor"],
  ["unknown", "Unknown"],
] as const;

export function Desk() {
  const [viewerName, setViewerName] = useState("");
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [draft, setDraft] = useState<PieceDraft>(EMPTY_DRAFT);
  const [editing, setEditing] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<PieceDraft>(EMPTY_DRAFT);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPiece, setSavingPiece] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ scope: "profile" | "collection"; text: string } | null>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [profileResponse, pieceResponse] = await Promise.all([
          fetch("/api/profile", { cache: "no-store" }),
          fetch("/api/pieces", { cache: "no-store" }),
        ]);
        const profileBody = await readJson(profileResponse);
        const pieceBody = await readJson(pieceResponse);
        if (!profileResponse.ok || !pieceResponse.ok) {
          throw new Error(messageOf(profileBody) || messageOf(pieceBody) || "The desk could not open.");
        }
        if (cancelled) return;
        setViewerName(stringOf(profileBody.viewer, "name"));
        setProfile(asProfile(profileBody.profile));
        setPieces(Array.isArray(pieceBody.pieces) ? pieceBody.pieces.map(asPiece) : []);
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "The desk could not open.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    noticeRef.current?.scrollIntoView({ block: notice?.scope === "collection" ? "start" : "nearest" });
  }, [notice]);

  const checks = useMemo(() => {
    return {
      name: profile.legalName.trim() !== "",
      contact: profile.phone.trim() !== "" || profile.email.trim() !== "",
      id: profile.idType !== "" && profile.idNumber.trim() !== "",
    };
  }, [profile]);

  const recordedValue = pieces.reduce((sum, piece) => sum + (piece.estimatedValueCents ?? 0), 0);
  const hasValue = pieces.some((piece) => piece.estimatedValueCents !== null);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setSavingProfile(true);
    setError("");
    setNotice(null);
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(profile),
      });
      const body = await readJson(response);
      if (!response.ok) throw new Error(messageOf(body) || "The identification could not be saved.");
      setProfile(asProfile(body.profile));
      setNotice({ scope: "profile", text: "Identification saved on this desk." });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The identification could not be saved.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function addPiece(event: React.FormEvent) {
    event.preventDefault();
    setSavingPiece(true);
    setError("");
    setNotice(null);
    try {
      const response = await fetch("/api/pieces", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(draft),
      });
      const body = await readJson(response);
      if (!response.ok) throw new Error(messageOf(body) || "The piece could not be added.");
      const piece = asPiece(body.piece);
      setPieces((current) => [piece, ...current]);
      setDraft(EMPTY_DRAFT);
      setNotice({ scope: "collection", text: `${piece.title} is on the desk.` });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The piece could not be added.");
    } finally {
      setSavingPiece(false);
    }
  }

  async function savePiece(id: string) {
    setSavingPiece(true);
    setError("");
    setNotice(null);
    try {
      const response = await fetch(`/api/pieces/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(editDraft),
      });
      const body = await readJson(response);
      if (!response.ok) throw new Error(messageOf(body) || "The piece could not be updated.");
      const piece = asPiece(body.piece);
      setPieces((current) => current.map((item) => (item.id === id ? piece : item)));
      setEditing(null);
      setNotice({ scope: "collection", text: `${piece.title} updated.` });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The piece could not be updated.");
    } finally {
      setSavingPiece(false);
    }
  }

  async function removePiece(id: string) {
    setSavingPiece(true);
    setError("");
    setNotice(null);
    try {
      const response = await fetch(`/api/pieces/${id}`, { method: "DELETE" });
      if (!response.ok && response.status !== 204) {
        const body = await readJson(response);
        throw new Error(messageOf(body) || "The piece could not be removed.");
      }
      setPieces((current) => current.filter((item) => item.id !== id));
      setConfirming(null);
      setNotice({ scope: "collection", text: "Piece removed from the desk." });
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The piece could not be removed.");
    } finally {
      setSavingPiece(false);
    }
  }

  function beginEdit(piece: Piece) {
    setEditing(piece.id);
    setConfirming(null);
    setEditDraft({
      title: piece.title,
      category: piece.category,
      era: piece.era,
      maker: piece.maker,
      materials: piece.materials,
      condition: piece.condition,
      provenance: piece.provenance,
      estimatedValue: piece.estimatedValueCents === null ? "" : (piece.estimatedValueCents / 100).toFixed(2),
      acquiredOn: piece.acquiredOn,
      location: piece.location,
      notes: piece.notes,
    });
  }

  return (
    <main className="frame">
      <header className="mast">
        <p className="eyebrow">Private ledger</p>
        <h1>Antique Desk</h1>
        <p className="lede">
          Fill in your identification, then record each antique in your care. What you save stays on this desk.
        </p>
        <p className="viewer">{viewerName ? `Open for ${viewerName}` : "Open for you"}</p>
      </header>

      {error ? (
        <p className="banner" role="alert">
          {error}
        </p>
      ) : null}

      <section className="status" aria-label="Desk summary">
        <article className={checks.name && checks.contact && checks.id ? "ready" : "open"}>
          <p>Identification</p>
          <strong>{checks.name && checks.contact && checks.id ? "On file" : loading ? "Opening" : "Needs you"}</strong>
        </article>
        <article>
          <p>Pieces</p>
          <strong>{pieces.length}</strong>
        </article>
        <article>
          <p>Recorded value</p>
          <strong>{hasValue ? money(recordedValue) : "—"}</strong>
        </article>
      </section>

      <div className="layout">
        <form className="panel" onSubmit={saveProfile}>
          <h2>Your identification</h2>
          <p className="hint">Legal name is required. Add a phone or email, then the ID you want kept on file.</p>
          <div className="fields">
            <Field label="Legal name" value={profile.legalName} onChange={(legalName) => setProfile({ ...profile, legalName })} required />
            <Field label="Preferred name" value={profile.preferredName} onChange={(preferredName) => setProfile({ ...profile, preferredName })} />
            <Field label="Phone" value={profile.phone} onChange={(phone) => setProfile({ ...profile, phone })} />
            <Field label="Email" value={profile.email} onChange={(email) => setProfile({ ...profile, email })} type="email" />
            <Field className="span-2" label="Street address" value={profile.addressLine1} onChange={(addressLine1) => setProfile({ ...profile, addressLine1 })} />
            <Field className="span-2" label="Address line 2" value={profile.addressLine2} onChange={(addressLine2) => setProfile({ ...profile, addressLine2 })} />
            <Field label="City" value={profile.city} onChange={(city) => setProfile({ ...profile, city })} />
            <Field label="State or region" value={profile.region} onChange={(region) => setProfile({ ...profile, region })} />
            <Field label="Postal code" value={profile.postalCode} onChange={(postalCode) => setProfile({ ...profile, postalCode })} />
            <Field label="Country" value={profile.country} onChange={(country) => setProfile({ ...profile, country })} />
          </div>
          <hr className="rule" />
          <div className="fields">
            <Select label="ID type" value={profile.idType} options={ID_TYPES} onChange={(idType) => setProfile({ ...profile, idType })} />
            <Field label="ID number" value={profile.idNumber} onChange={(idNumber) => setProfile({ ...profile, idNumber })} autoComplete="off" />
            <Field label="Issued by" value={profile.idIssuer} onChange={(idIssuer) => setProfile({ ...profile, idIssuer })} />
            <Field label="Expires" value={profile.idExpires} onChange={(idExpires) => setProfile({ ...profile, idExpires })} type="date" />
            <TextArea className="span-2" label="Notes" value={profile.notes} onChange={(notes) => setProfile({ ...profile, notes })} />
          </div>
          <div className="actions">
            <button className="primary" type="submit" disabled={savingProfile || loading}>
              {savingProfile ? "Saving…" : "Save identification"}
            </button>
            {notice?.scope === "profile" ? (
              <p className="saved" role="status" ref={noticeRef}>
                {notice.text}
              </p>
            ) : null}
            {profile.updatedAt ? <p className="saved">Last saved {when(profile.updatedAt)}</p> : null}
          </div>
        </form>

        <section className="panel" aria-labelledby="collection-heading">
          <h2 id="collection-heading">Collection</h2>
          <p className="hint">Add a piece when you are ready. Title is the only required field.</p>
          {notice?.scope === "collection" ? (
            <p className="banner notice" role="status" ref={noticeRef}>
              {notice.text}
            </p>
          ) : null}
          {pieces.length === 0 ? (
            <p className="empty">{loading ? "Opening the collection…" : "No pieces on the desk yet."}</p>
          ) : (
            <div className="piece-list">
              {pieces.map((piece) => (
                <article className="piece" key={piece.id}>
                  {editing === piece.id ? (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void savePiece(piece.id);
                      }}
                    >
                      <h3>Edit this piece</h3>
                      <PieceFields draft={editDraft} onChange={setEditDraft} idPrefix={piece.id} />
                      <div className="actions">
                        <button className="primary" type="submit" disabled={savingPiece}>
                          Save piece
                        </button>
                        <button className="quiet-btn" type="button" onClick={() => setEditing(null)}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <h3>{piece.title}</h3>
                      <p className="meta">
                        {[labelOf(CATEGORIES, piece.category), piece.era, piece.maker, labelOf(CONDITIONS, piece.condition)]
                          .filter(Boolean)
                          .join(" · ") || "Details still open"}
                      </p>
                      <p className="meta">
                        {piece.estimatedValueCents === null ? "Value unrecorded" : money(piece.estimatedValueCents)}
                        {piece.location ? ` · ${piece.location}` : ""}
                      </p>
                      <div className="actions">
                        <button className="quiet-btn" type="button" onClick={() => beginEdit(piece)}>
                          Edit
                        </button>
                        {confirming === piece.id ? (
                          <button className="danger" type="button" onClick={() => void removePiece(piece.id)} disabled={savingPiece}>
                            Confirm remove
                          </button>
                        ) : (
                          <button className="danger" type="button" onClick={() => setConfirming(piece.id)}>
                            Remove
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
          {editing === null ? (
            <form className="add-piece" onSubmit={addPiece}>
              <h3>Add a piece</h3>
              <PieceFields draft={draft} onChange={setDraft} idPrefix="new" />
              <div className="actions">
                <button className="primary" type="submit" disabled={savingPiece || loading}>
                  {savingPiece ? "Saving…" : "Add piece"}
                </button>
              </div>
            </form>
          ) : null}
        </section>
      </div>
    </main>
  );
}

function PieceFields({
  draft,
  onChange,
  idPrefix,
}: {
  draft: PieceDraft;
  onChange: (draft: PieceDraft) => void;
  idPrefix: string;
}) {
  return (
    <div className="fields">
      <Field id={`${idPrefix}-title`} className="span-2" label="Title" value={draft.title} onChange={(title) => onChange({ ...draft, title })} required />
      <Select id={`${idPrefix}-category`} label="Category" value={draft.category} options={CATEGORIES} onChange={(category) => onChange({ ...draft, category })} />
      <Field id={`${idPrefix}-era`} label="Era or year" value={draft.era} onChange={(era) => onChange({ ...draft, era })} />
      <Field id={`${idPrefix}-maker`} label="Maker" value={draft.maker} onChange={(maker) => onChange({ ...draft, maker })} />
      <Field id={`${idPrefix}-materials`} label="Materials" value={draft.materials} onChange={(materials) => onChange({ ...draft, materials })} />
      <Select id={`${idPrefix}-condition`} label="Condition" value={draft.condition} options={CONDITIONS} onChange={(condition) => onChange({ ...draft, condition })} />
      <Field id={`${idPrefix}-value`} label="Estimated value (USD)" value={draft.estimatedValue} onChange={(estimatedValue) => onChange({ ...draft, estimatedValue })} inputMode="decimal" />
      <Field id={`${idPrefix}-acquired`} label="Acquired" value={draft.acquiredOn} onChange={(acquiredOn) => onChange({ ...draft, acquiredOn })} type="date" />
      <Field id={`${idPrefix}-location`} className="span-2" label="Where it is kept" value={draft.location} onChange={(location) => onChange({ ...draft, location })} />
      <TextArea id={`${idPrefix}-provenance`} className="span-2" label="Provenance" value={draft.provenance} onChange={(provenance) => onChange({ ...draft, provenance })} />
      <TextArea id={`${idPrefix}-notes`} className="span-2" label="Notes" value={draft.notes} onChange={(notes) => onChange({ ...draft, notes })} />
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  className,
  autoComplete,
  inputMode,
  id,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  className?: string;
  autoComplete?: string;
  inputMode?: "decimal" | "text";
  id?: string;
}) {
  const fieldId = id ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <div className={`field ${className ?? ""}`}>
      <label htmlFor={fieldId}>{label}</label>
      <input
        id={fieldId}
        type={type}
        value={value}
        required={required}
        autoComplete={autoComplete}
        inputMode={inputMode}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function Select({
  label,
  value,
  options,
  onChange,
  id,
}: {
  label: string;
  value: string;
  options: readonly (readonly [string, string])[];
  onChange: (value: string) => void;
  id?: string;
}) {
  const fieldId = id ?? label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}</label>
      <select id={fieldId} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([option, text]) => (
          <option key={option || "blank"} value={option}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}

function TextArea({
  label,
  value,
  onChange,
  className,
  id,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  id?: string;
}) {
  const fieldId = id ?? `${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-notes`;
  return (
    <div className={`field ${className ?? ""}`}>
      <label htmlFor={fieldId}>{label}</label>
      <textarea id={fieldId} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  if (response.status === 204) return {};
  const text = await response.text();
  if (!text) return {};
  try {
    const body: unknown = JSON.parse(text);
    if (typeof body === "object" && body !== null) return body as Record<string, unknown>;
  } catch {
    return {};
  }
  return {};
}

function messageOf(body: Record<string, unknown>): string {
  return typeof body.error === "string" ? body.error : "";
}

function stringOf(value: unknown, key: string): string {
  if (typeof value !== "object" || value === null) return "";
  const field = (value as Record<string, unknown>)[key];
  return typeof field === "string" ? field : "";
}

function asProfile(value: unknown): Profile {
  const source = recordOf(value);
  return {
    legalName: text(source.legalName),
    preferredName: text(source.preferredName),
    phone: text(source.phone),
    email: text(source.email),
    addressLine1: text(source.addressLine1),
    addressLine2: text(source.addressLine2),
    city: text(source.city),
    region: text(source.region),
    postalCode: text(source.postalCode),
    country: text(source.country),
    idType: text(source.idType),
    idNumber: text(source.idNumber),
    idIssuer: text(source.idIssuer),
    idExpires: text(source.idExpires),
    notes: text(source.notes),
    updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : null,
  };
}

function asPiece(value: unknown): Piece {
  const source = recordOf(value);
  const cents = source.estimatedValueCents;
  return {
    id: text(source.id),
    title: text(source.title),
    category: text(source.category),
    era: text(source.era),
    maker: text(source.maker),
    materials: text(source.materials),
    condition: text(source.condition),
    provenance: text(source.provenance),
    estimatedValueCents: typeof cents === "number" ? cents : null,
    acquiredOn: text(source.acquiredOn),
    location: text(source.location),
    notes: text(source.notes),
    updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : null,
  };
}

function recordOf(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null) return value as Record<string, unknown>;
  return {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function money(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

function when(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function labelOf(options: readonly (readonly [string, string])[], value: string): string {
  if (value === "") return "";
  return options.find(([option]) => option === value)?.[1] ?? "";
}
