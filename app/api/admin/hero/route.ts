import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mkdir, writeFile, chmod } from "fs/promises";
import path from "path";

export async function GET() {
  const items = await prisma.carouselItem.findMany({
    orderBy: { order: "asc" },
  });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;
    const title = (form.get("title") as string) || "";
    const type = (form.get("type") as string) || "image";

    if (!file)
      return NextResponse.json({ error: "File wajib diisi." }, { status: 400 });

    const ext = file.name.split(".").pop() || "jpg";
    const filename = `hero-${Date.now()}.${ext}`;

    // ✅ HANYA INI YANG BERUBAH: pisah folder berdasarkan tipe
    const isVideo = type === "video";
    const subDir = isVideo ? "videos" : path.join("images", "hero");
    const uploadDir = path.join(process.cwd(), "public", subDir);
    await mkdir(uploadDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    const filePath = path.join(uploadDir, filename);
    await writeFile(filePath, buffer);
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
