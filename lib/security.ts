import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { unlink } from "fs/promises";
import path from "path";

export type AdminAuthResult =
  | { authenticated: true; userId: string; email: string }
  | { authenticated: false; response: NextResponse };

/**
 * Verifies an authenticated admin session on the server for API route handlers.
 */
export async function requireAdmin(): Promise<AdminAuthResult> {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return {
      authenticated: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return {
    authenticated: true,
    userId: session.user.id,
    email: session.user.email,
  };
}

/**
 * Verifies an authenticated admin session on the server for Server Actions.
 */
export async function requireAdminSession(): Promise<{
  userId: string;
  email: string;
} | null> {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return null;
  }
  return {
    userId: session.user.id,
    email: session.user.email,
  };
}

/**
 * Safely deletes a file inside `baseDir`, preventing path traversal.
 */
export async function safeUnlink(
  baseDir: string,
  unsafeFilename: string,
): Promise<void> {
  if (!unsafeFilename) return;
  const baseName = path.basename(unsafeFilename);
  if (!baseName || baseName === "." || baseName === "..") return;

  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, baseName);

  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error("Invalid file path");
  }

  await unlink(resolvedTarget).catch(() => {});
}

type DetectedFileType = {
  kind: "image" | "video";
  ext: string;
  mime: string;
};

/**
 * Inspects file magic bytes to determine the true file type,
 * ignoring client-supplied filenames and MIME types.
 */
function detectFileTypeFromBytes(buf: Buffer): DetectedFileType | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { kind: "image", ext: "jpg", mime: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { kind: "image", ext: "png", mime: "image/png" };
  }

  // GIF: GIF87a / GIF89a
  const header6 = buf.subarray(0, 6).toString("ascii");
  if (header6 === "GIF87a" || header6 === "GIF89a") {
    return { kind: "image", ext: "gif", mime: "image/gif" };
  }

  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { kind: "image", ext: "webp", mime: "image/webp" };
  }

  // MP4 / MOV: ....ftyp
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii");
    const ext = brand === "qt  " ? "mov" : "mp4";
    return {
      kind: "video",
      ext,
      mime: ext === "mov" ? "video/quicktime" : "video/mp4",
    };
  }

  // WebM: 1A 45 DF A3
  if (
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return { kind: "video", ext: "webm", mime: "video/webm" };
  }

  return null;
}

export async function validateUploadFile(
  file: unknown,
  options: {
    allowImage?: boolean;
    allowVideo?: boolean;
    maxImageBytes?: number;
    maxVideoBytes?: number;
  } = {},
): Promise<
  | {
      ok: true;
      buffer: Buffer;
      kind: "image" | "video";
      ext: string;
      mime: string;
    }
  | { ok: false; error: string; status: number }
> {
  const {
    allowImage = true,
    allowVideo = false,
    maxImageBytes = 5 * 1024 * 1024,
    maxVideoBytes = 50 * 1024 * 1024,
  } = options;

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "File tidak ditemukan.", status: 400 };
  }

  const hardMax = allowVideo ? maxVideoBytes : maxImageBytes;
  if (file.size > hardMax) {
    return {
      ok: false,
      error: `Ukuran file melebihi batas maksimum (${Math.round(hardMax / (1024 * 1024))}MB).`,
      status: 400,
    };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectFileTypeFromBytes(buffer);

  if (!detected) {
    return {
      ok: false,
      error: "Format file tidak didukung atau tidak valid.",
      status: 400,
    };
  }

  if (detected.kind === "image" && !allowImage) {
    return {
      ok: false,
      error: "Hanya file video yang diperbolehkan.",
      status: 400,
    };
  }

  if (detected.kind === "video" && !allowVideo) {
    return {
      ok: false,
      error: "Hanya file gambar yang diperbolehkan.",
      status: 400,
    };
  }

  const typeLimit = detected.kind === "video" ? maxVideoBytes : maxImageBytes;
  if (buffer.length > typeLimit) {
    return {
      ok: false,
      error: `Ukuran ${detected.kind} melebihi batas (${Math.round(typeLimit / (1024 * 1024))}MB).`,
      status: 400,
    };
  }

  return {
    ok: true,
    buffer,
    kind: detected.kind,
    ext: detected.ext,
    mime: detected.mime,
  };
}

const ALLOWED_STATUSES = new Set(["Active", "Inactive"]);

export function sanitizeStatus(
  value: unknown,
  fallback: "Active" | "Inactive" = "Active",
): "Active" | "Inactive" {
  return typeof value === "string" && ALLOWED_STATUSES.has(value)
    ? (value as "Active" | "Inactive")
    : fallback;
}

export function isValidSlug(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 1 &&
    value.length <= 120 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
  );
}

export function isValidEmail(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (value.length > 254 || /[\r\n]/.test(value)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const ALLOWED_HERO_PAGES = new Set([
  "our-team",
  "about",
  "atmosphere",
  "menu",
  "contact",
  "home",
]);

export function isAllowedHeroPage(page: unknown): page is string {
  return typeof page === "string" && ALLOWED_HERO_PAGES.has(page);
}
