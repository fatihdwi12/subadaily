import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { requireAdmin, validateUploadFile } from "@/lib/security";

export async function POST(req: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const form = await req.formData();
    const slot = form.get("slot");
    if (slot !== "1" && slot !== "2") {
      return NextResponse.json({ error: "Slot tidak valid." }, { status: 400 });
    }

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

    const filename = `about-photo${slot}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${validated.ext}`;
    const uploadDir = path.join(process.cwd(), "public", "images", "about");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), validated.buffer);

    const existing = await prisma.aboutContent.findFirst();
    const data = slot === "1" ? { photo1: filename } : { photo2: filename };
    if (existing) {
      await prisma.aboutContent.update({ where: { id: existing.id }, data });
    } else {
      await prisma.aboutContent.create({ data });
    }

    return NextResponse.json({ filename });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal upload." }, { status: 500 });
  }
}
