import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mkdir, writeFile, chmod } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { requireAdmin, validateUploadFile } from "@/lib/security";

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const items = await prisma.carouselItem.findMany({
    orderBy: { order: "asc" },
  });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const form = await req.formData();
    const title = ((form.get("title") as string) || "").trim();

    const validated = await validateUploadFile(form.get("file"), {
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

    const type = validated.kind;
    const filename = `hero-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${validated.ext}`;
    const subDir = type === "video" ? "videos" : path.join("images", "hero");
    const uploadDir = path.join(process.cwd(), "public", subDir);
    await mkdir(uploadDir, { recursive: true });

    const filePath = path.join(uploadDir, filename);
    await writeFile(filePath, validated.buffer);
    await chmod(filePath, 0o644);

    const lastItem = await prisma.carouselItem.findFirst({
      orderBy: { order: "desc" },
    });
    const nextOrder = (lastItem?.order ?? 0) + 1;

    const item = await prisma.carouselItem.create({
      data: { type, filename, title, order: nextOrder, status: "Active" },
    });

    return NextResponse.json(item);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Upload gagal." }, { status: 500 });
  }
}
