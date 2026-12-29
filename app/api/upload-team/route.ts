import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { requireAdmin, validateUploadFile } from "@/lib/security";

export async function POST(req: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const formData = await req.formData();
  const validated = await validateUploadFile(formData.get("file"), {
    allowImage: true,
    allowVideo: false,
    maxImageBytes: 5 * 1024 * 1024,
  });

  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error },
      { status: validated.status },
    );
  }

  const filename = `team-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${validated.ext}`;
  const uploadDir = path.join(process.cwd(), "public", "images", "team");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(path.join(uploadDir, filename), validated.buffer);

  return NextResponse.json({ url: `/images/team/${filename}` });
}
