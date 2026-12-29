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

  const { id } = await params;
  const body = await req.json();

  const item = await prisma.carouselItem.update({
    where: { id },
    data: {
      ...(typeof body?.title === "string" && { title: body.title.trim() }),
      ...(body?.status !== undefined && {
        status: sanitizeStatus(body.status),
      }),
      ...(body?.order !== undefined && { order: Number(body.order) || 0 }),
    },
  });
  return NextResponse.json(item);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const { id } = await params;

  const item = await prisma.carouselItem.findUnique({ where: { id } });
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const baseDir =
    item.type === "video"
      ? path.join(process.cwd(), "public", "videos")
      : path.join(process.cwd(), "public", "images", "hero");
  await safeUnlink(baseDir, item.filename);

  await prisma.carouselItem.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
