import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import {
  requireAdmin,
  validateUploadFile,
  sanitizeStatus,
} from "@/lib/security";

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const items = await prisma.heroBanner.findMany({
    where: { page: "menu" },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const form = await req.formData();
    const status = sanitizeStatus(form.get("status"));

    const validated = await validateUploadFile(form.get("file"), {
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

    const filename = `hero-menu-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${validated.ext}`;
    const uploadDir = path.join(process.cwd(), "public", "images", "hero");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), validated.buffer);

    const item = await prisma.heroBanner.create({
      data: { page: "menu", status, image: filename },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal menambahkan." }, { status: 500 });
  }
}
