import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import path from "path";
import { requireAdmin, sanitizeStatus, safeUnlink } from "@/lib/security";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const { id } = await params;

    const item = await prisma.media.findUnique({ where: { id } });

    if (!item)
      return NextResponse.json(
        { error: "Media tidak ditemukan." },
        { status: 404 },
      );

    await safeUnlink(
      path.join(process.cwd(), "public", "images", "media"),
      item.filename,
    );

    await prisma.media.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE MEDIA ERROR:", error);
    return NextResponse.json(
      { error: "Gagal menghapus media." },
      { status: 500 },
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const { id } = await params;
    const body = await req.json();

    const item = await prisma.media.update({
      where: { id },
      data: {
        ...(typeof body?.title === "string" && { title: body.title.trim() }),
        ...(body?.status !== undefined && {
          status: sanitizeStatus(body.status),
        }),
        ...(body?.order !== undefined && { order: Number(body.order) || 0 }),
      },
    });

    return NextResponse.json({ item });
  } catch (error) {
    console.error("PATCH MEDIA ERROR:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui media." },
      { status: 500 },
    );
  }
}
