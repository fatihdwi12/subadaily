import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { requireAdmin, validateUploadFile } from "@/lib/security";

export async function POST(req: Request) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const formData = await req.formData();
  const validated = await validateUploadFile(formData.get("file"), {
    allowImage: true,
    allowVideo: true,
    maxImageBytes: 5 * 1024 * 1024,
    maxVideoBytes: 50 * 1024 * 1024,
  });

  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error },
      { status: validated.status },
    );
  }

  const filename = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}.${validated.ext}`;
  const subDir = validated.kind === "video" ? "videos" : "images/uploads";
  const uploadDir = path.join(process.cwd(), "public", subDir);

  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), validated.buffer);

  return NextResponse.json({
    path: `/${subDir}/${filename}`,
  });
}
