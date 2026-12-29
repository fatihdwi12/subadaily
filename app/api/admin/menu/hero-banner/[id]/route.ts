import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import path from "path";
import { requireAdmin, sanitizeStatus, safeUnlink } from "@/lib/security";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const { id } = await params;
    const body = await req.json();
    const item = await prisma.heroBanner.update({
      where: { id },
      data: {
        ...(body?.status !== undefined && {
          status: sanitizeStatus(body.status),
        }),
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

    const item = await prisma.heroBanner.findUnique({ where: { id } });
    if (!item) {
      return NextResponse.json({ error: "Tidak ditemukan." }, { status: 404 });
    }

    await safeUnlink(
      path.join(process.cwd(), "public", "images", "hero"),
      item.image,
    );

    await prisma.heroBanner.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal menghapus." }, { status: 500 });
  }
}
