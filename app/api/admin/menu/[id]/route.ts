import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import {
  requireAdmin,
  validateUploadFile,
  sanitizeStatus,
  isValidSlug,
  safeUnlink,
} from "@/lib/security";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const { id } = await params;
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      const name = ((form.get("name") as string) || "").trim();
      const price = Number(form.get("price"));
      const category = ((form.get("category") as string) || "").trim();
      const slug = ((form.get("slug") as string) || "").trim();
      const status = sanitizeStatus(form.get("status"));
      const order = Number(form.get("order")) || 0;
      const description = ((form.get("description") as string) || "").trim();
      const file = form.get("file");

      if (!name || !isValidSlug(slug) || !Number.isFinite(price) || price < 0) {
        return NextResponse.json(
          { error: "Data menu tidak valid." },
          { status: 400 },
        );
      }

      let filename: string | undefined = undefined;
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
        await writeFile(path.join(uploadDir, filename), validated.buffer);
      }

      const item = await prisma.menuItem.update({
        where: { id },
        data: {
          name,
          price,
          category,
          slug,
          status,
          order,
          description,
          ...(filename ? { image: filename } : {}),
        },
      });
      return NextResponse.json(item);
    }

    const body = await req.json();
    const item = await prisma.menuItem.update({
      where: { id },
      data: {
        ...(body?.status !== undefined && {
          status: sanitizeStatus(body.status),
        }),
        ...(body?.order !== undefined && { order: Number(body.order) || 0 }),
        ...(typeof body?.name === "string" && { name: body.name.trim() }),
      },
    });
    return NextResponse.json(item);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal mengupdate." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const { id } = await params;
    const item = await prisma.menuItem.findUnique({ where: { id } });
    if (!item)
      return NextResponse.json({ error: "Tidak ditemukan." }, { status: 404 });

    if (item.image) {
      await safeUnlink(
        path.join(process.cwd(), "public", "images", "menu"),
        item.image,
      );
    }

    await prisma.menuItem.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal menghapus." }, { status: 500 });
  }
}
