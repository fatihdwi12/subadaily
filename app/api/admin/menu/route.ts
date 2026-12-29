import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mkdir, writeFile, chmod } from "fs/promises";
import { revalidatePath } from "next/cache";
import path from "path";
import crypto from "crypto";
import {
  requireAdmin,
  validateUploadFile,
  sanitizeStatus,
  isValidSlug,
} from "@/lib/security";

export async function GET() {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const items = await prisma.menuItem.findMany({ orderBy: { order: "asc" } });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const form = await req.formData();
    const name = ((form.get("name") as string) || "").trim();
    const price = Number(form.get("price")) || 0;
    const category = ((form.get("category") as string) || "Coffee").trim();
    const slug = ((form.get("slug") as string) || "").trim();
    const status = sanitizeStatus(form.get("status"));
    const description = ((form.get("description") as string) || "").trim();
    const orderValue = form.get("order") as string | null;
    const file = form.get("file");

    if (!name || !isValidSlug(slug) || price < 0) {
      return NextResponse.json(
        { error: "Nama, slug, dan harga harus valid." },
        { status: 400 },
      );
    }

    const existing = await prisma.menuItem.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json(
        { error: "Slug sudah digunakan." },
        { status: 400 },
      );
    }

    let filename: string | null = null;
    if (file instanceof File && file.size > 0) {
      const validated = await validateUploadFile(file, {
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

      filename = `menu-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${validated.ext}`;
      const uploadDir = path.join(process.cwd(), "public", "images", "menu");
      await mkdir(uploadDir, { recursive: true });
      const filePath = path.join(uploadDir, filename);
      await writeFile(filePath, validated.buffer);
      await chmod(filePath, 0o644);
    }

    let finalOrder = 0;
    if (orderValue && orderValue !== "" && Number.isFinite(Number(orderValue))) {
      finalOrder = Number(orderValue);
    } else {
      const last = await prisma.menuItem.findFirst({
        orderBy: { order: "desc" },
      });
      finalOrder = (last?.order ?? -1) + 1;
    }

    const item = await prisma.menuItem.create({
      data: {
        name,
        price,
        category,
        slug,
        status,
        description,
        order: finalOrder,
        image: filename,
      },
    });

    revalidatePath("/menu");
    revalidatePath("/");

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Gagal menambahkan menu." },
      { status: 500 },
    );
  }
}
