import { sql } from "./db";

export const ID_TYPES = ["drivers-license", "state-id", "passport", "collector-number", "other"] as const;
export const CATEGORIES = [
  "furniture",
  "ceramics",
  "silver",
  "jewelry",
  "art",
  "textiles",
  "clocks",
  "books",
  "glass",
  "other",
] as const;
export const CONDITIONS = ["excellent", "good", "fair", "poor", "unknown"] as const;

const PIECE_LIMIT = 400;
const VALUE_CAP_CENTS = 100_000_000_000;

export type ProfileInput = {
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
};

export type ProfileRecord = ProfileInput & { updatedAt: string | null };

export type PieceInput = {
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
};

export type PieceRecord = PieceInput & { id: string; updatedAt: string | null };

type ProfileRow = {
  legal_name: string;
  preferred_name: string;
  phone: string;
  email: string;
  address_line1: string;
  address_line2: string;
  city: string;
  region: string;
  postal_code: string;
  country: string;
  id_type: string;
  id_number: string;
  id_issuer: string;
  id_expires: string;
  notes: string;
  updated_at: unknown;
};

type PieceRow = {
  id: string;
  title: string;
  category: string;
  era: string;
  maker: string;
  materials: string;
  condition: string;
  provenance: string;
  estimated_value_cents: unknown;
  acquired_on: string;
  location: string;
  notes: string;
  updated_at: unknown;
};

export function emptyProfile(): ProfileRecord {
  return {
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
}

export function parseProfile(body: unknown): { ok: true; value: ProfileInput } | { ok: false; error: string } {
  const source = objectOf(body);
  const legalName = clip(source.legalName, 120);
  if (legalName === "") return { ok: false, error: "Enter your legal name." };
  const phone = phoneOrEmpty(source.phone);
  if (phone === "bad") return { ok: false, error: "Enter a phone number using digits, spaces, and + ( ) . -." };
  const email = emailOrEmpty(source.email);
  if (email === "bad") return { ok: false, error: "Enter a valid email address, or leave it blank." };
  const idType = clip(source.idType, 40);
  const idNumber = clip(source.idNumber, 64);
  if (idType !== "" && !ID_TYPES.includes(idType as (typeof ID_TYPES)[number])) {
    return { ok: false, error: "Choose an identification type from the list." };
  }
  if ((idType === "") !== (idNumber === "")) {
    return { ok: false, error: "Enter both the identification type and the number, or leave both blank." };
  }
  const idExpires = dateOrEmpty(source.idExpires);
  if (idExpires === "bad") return { ok: false, error: "Enter the identification expiration as a real date, or leave it blank." };
  return {
    ok: true,
    value: {
      legalName,
      preferredName: clip(source.preferredName, 120),
      phone,
      email,
      addressLine1: clip(source.addressLine1, 160),
      addressLine2: clip(source.addressLine2, 160),
      city: clip(source.city, 80),
      region: clip(source.region, 80),
      postalCode: clip(source.postalCode, 20),
      country: clip(source.country, 80),
      idType,
      idNumber,
      idIssuer: clip(source.idIssuer, 80),
      idExpires,
      notes: clip(source.notes, 2000),
    },
  };
}

export function parsePiece(body: unknown): { ok: true; value: PieceInput } | { ok: false; error: string } {
  const source = objectOf(body);
  const title = clip(source.title, 160);
  if (title === "") return { ok: false, error: "Give the piece a title." };
  const category = clip(source.category, 40);
  if (category !== "" && !CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
    return { ok: false, error: "Choose a category from the list." };
  }
  const condition = clip(source.condition, 40);
  if (condition !== "" && !CONDITIONS.includes(condition as (typeof CONDITIONS)[number])) {
    return { ok: false, error: "Choose a condition from the list." };
  }
  const acquiredOn = dateOrEmpty(source.acquiredOn);
  if (acquiredOn === "bad") return { ok: false, error: "Enter the acquisition date as a real date, or leave it blank." };
  const estimatedValueCents = centsOrNull(source.estimatedValue);
  if (estimatedValueCents === "bad") {
    return { ok: false, error: "Enter the estimated value in dollars, such as 1250 or 1250.50, or leave it blank." };
  }
  return {
    ok: true,
    value: {
      title,
      category,
      era: clip(source.era, 80),
      maker: clip(source.maker, 120),
      materials: clip(source.materials, 160),
      condition,
      provenance: clip(source.provenance, 2000),
      estimatedValueCents,
      acquiredOn,
      location: clip(source.location, 120),
      notes: clip(source.notes, 2000),
    },
  };
}

export async function readProfile(owner: string): Promise<ProfileRecord> {
  const rows = await sql<ProfileRow>(
    `select legal_name, preferred_name, phone, email, address_line1, address_line2,
            city, region, postal_code, country, id_type, id_number, id_issuer, id_expires,
            notes, updated_at
     from owner_profiles where owner_sub = $1`,
    [owner],
  );
  const row = rows[0];
  if (!row) return emptyProfile();
  return profileFrom(row);
}

export async function saveProfile(owner: string, profile: ProfileInput): Promise<ProfileRecord> {
  const rows = await sql<ProfileRow>(
    `insert into owner_profiles (
       owner_sub, legal_name, preferred_name, phone, email, address_line1, address_line2,
       city, region, postal_code, country, id_type, id_number, id_issuer, id_expires, notes, updated_at
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16, now())
     on conflict (owner_sub) do update set
       legal_name = excluded.legal_name,
       preferred_name = excluded.preferred_name,
       phone = excluded.phone,
       email = excluded.email,
       address_line1 = excluded.address_line1,
       address_line2 = excluded.address_line2,
       city = excluded.city,
       region = excluded.region,
       postal_code = excluded.postal_code,
       country = excluded.country,
       id_type = excluded.id_type,
       id_number = excluded.id_number,
       id_issuer = excluded.id_issuer,
       id_expires = excluded.id_expires,
       notes = excluded.notes,
       updated_at = now()
     returning legal_name, preferred_name, phone, email, address_line1, address_line2,
               city, region, postal_code, country, id_type, id_number, id_issuer, id_expires,
               notes, updated_at`,
    [
      owner,
      profile.legalName,
      profile.preferredName,
      profile.phone,
      profile.email,
      profile.addressLine1,
      profile.addressLine2,
      profile.city,
      profile.region,
      profile.postalCode,
      profile.country,
      profile.idType,
      profile.idNumber,
      profile.idIssuer,
      profile.idExpires,
      profile.notes,
    ],
  );
  return profileFrom(rows[0]);
}

export async function listPieces(owner: string): Promise<PieceRecord[]> {
  const rows = await sql<PieceRow>(
    `select id, title, category, era, maker, materials, condition, provenance,
            estimated_value_cents, acquired_on, location, notes, updated_at
     from pieces where owner_sub = $1
     order by updated_at desc, title asc`,
    [owner],
  );
  return rows.map(pieceFrom);
}

export async function createPiece(owner: string, piece: PieceInput): Promise<PieceRecord | "full"> {
  const counts = await sql<{ count: string | number }>("select count(*) as count from pieces where owner_sub = $1", [
    owner,
  ]);
  if (Number(counts[0]?.count ?? 0) >= PIECE_LIMIT) return "full";
  const rows = await sql<PieceRow>(
    `insert into pieces (
       id, owner_sub, title, category, era, maker, materials, condition, provenance,
       estimated_value_cents, acquired_on, location, notes, updated_at
     ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13, now())
     returning id, title, category, era, maker, materials, condition, provenance,
               estimated_value_cents, acquired_on, location, notes, updated_at`,
    [crypto.randomUUID(), owner, ...pieceValues(piece)],
  );
  return pieceFrom(rows[0]);
}

export async function updatePiece(owner: string, id: string, piece: PieceInput): Promise<PieceRecord | null> {
  const rows = await sql<PieceRow>(
    `update pieces set
       title = $3, category = $4, era = $5, maker = $6, materials = $7, condition = $8,
       provenance = $9, estimated_value_cents = $10, acquired_on = $11, location = $12,
       notes = $13, updated_at = now()
     where id = $1 and owner_sub = $2
     returning id, title, category, era, maker, materials, condition, provenance,
               estimated_value_cents, acquired_on, location, notes, updated_at`,
    [id, owner, ...pieceValues(piece)],
  );
  return rows[0] ? pieceFrom(rows[0]) : null;
}

export async function deletePiece(owner: string, id: string): Promise<boolean> {
  const rows = await sql<{ id: string }>("delete from pieces where id = $1 and owner_sub = $2 returning id", [
    id,
    owner,
  ]);
  return rows.length > 0;
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function pieceValues(piece: PieceInput): unknown[] {
  return [
    piece.title,
    piece.category,
    piece.era,
    piece.maker,
    piece.materials,
    piece.condition,
    piece.provenance,
    piece.estimatedValueCents,
    piece.acquiredOn,
    piece.location,
    piece.notes,
  ];
}

function profileFrom(row: ProfileRow): ProfileRecord {
  return {
    legalName: row.legal_name,
    preferredName: row.preferred_name,
    phone: row.phone,
    email: row.email,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2,
    city: row.city,
    region: row.region,
    postalCode: row.postal_code,
    country: row.country,
    idType: row.id_type,
    idNumber: row.id_number,
    idIssuer: row.id_issuer,
    idExpires: row.id_expires,
    notes: row.notes,
    updatedAt: stamp(row.updated_at),
  };
}

function pieceFrom(row: PieceRow): PieceRecord {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    era: row.era,
    maker: row.maker,
    materials: row.materials,
    condition: row.condition,
    provenance: row.provenance,
    estimatedValueCents: centsOut(row.estimated_value_cents),
    acquiredOn: row.acquired_on,
    location: row.location,
    notes: row.notes,
    updatedAt: stamp(row.updated_at),
  };
}

function objectOf(body: unknown): Record<string, unknown> {
  if (typeof body === "object" && body !== null && !Array.isArray(body)) return body as Record<string, unknown>;
  return {};
}

function clip(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

function phoneOrEmpty(value: unknown): string | "bad" {
  const text = clip(value, 40);
  if (text === "") return "";
  if (!/^[0-9+().\-\s]{7,40}$/.test(text)) return "bad";
  return text;
}

function emailOrEmpty(value: unknown): string | "bad" {
  const text = clip(value, 200);
  if (text === "") return "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return "bad";
  return text;
}

function dateOrEmpty(value: unknown): string | "bad" {
  const text = clip(value, 10);
  if (text === "") return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return "bad";
  const [year, month, day] = text.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return "bad";
  if (year < 1800 || year > 2200) return "bad";
  return text;
}

function centsOrNull(value: unknown): number | null | "bad" {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string" && typeof value !== "number") return "bad";
  const raw = String(value).trim().replace(/[$,\s]/g, "");
  if (raw === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return "bad";
  const [dollars, fraction = ""] = raw.split(".");
  const cents = Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents > VALUE_CAP_CENTS) return "bad";
  return cents;
}

function centsOut(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const cents = typeof value === "bigint" ? Number(value) : Number(value);
  if (!Number.isSafeInteger(cents)) return null;
  return cents;
}

function stamp(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  if (typeof value === "string" && value !== "") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  return null;
}
