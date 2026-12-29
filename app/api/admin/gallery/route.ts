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

  const items = await prisma.gallery.findMany({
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
    const status = sanitizeStatus(form.get("status"));
    const orderValue = form.get("order") as string | null;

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
    const filename = `${type}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${validated.ext}`;
    const uploadDir =
      type === "video"
        ? path.join(process.cwd(), "public", "videos")
        : path.join(process.cwd(), "public", "images", "gallery");

    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), validated.buffer);

    let finalOrder = 0;
    if (orderValue && orderValue !== "" && Number.isFinite(Number(orderValue))) {
      finalOrder = Number(orderValue);
    } else {
      const lastItem = await prisma.gallery.findFirst({
        orderBy: { order: "desc" },
      });
      finalOrder = (lastItem?.order ?? -1) + 1;
    }

    const item = await prisma.gallery.create({
      data: { title, status, order: finalOrder, type, filename },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal menambahkan." }, { status: 500 });
  }
}
