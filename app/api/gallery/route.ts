import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireAdmin, sanitizeStatus } from "@/lib/security";

export async function GET() {
  const items = await prisma.gallery.findMany({
    where: { status: "Active" },
    orderBy: { order: "asc" },
  });

  return NextResponse.json(items, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
      Pragma: "no-cache",
    },
  });
}

export async function POST(req: Request) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const body = await req.json();
  const type = body?.type === "video" ? "video" : "image";
  const filename =
    typeof body?.filename === "string" ? body.filename.trim() : "";

  if (!filename) {
    return NextResponse.json(
      { error: "Filename wajib diisi." },
      { status: 400 },
    );
  }

  const item = await prisma.gallery.create({
    data: {
      type,
      filename,
      thumbnail:
        typeof body?.thumbnail === "string" ? body.thumbnail.trim() : null,
      title: typeof body?.title === "string" ? body.title.trim() : null,
      order: Number.isFinite(Number(body?.order)) ? Number(body.order) : 0,
      status: sanitizeStatus(body?.status),
    },
  });

  revalidatePath("/");
  return NextResponse.json(item);
}

export async function PUT(req: Request) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const body = await req.json();
  if (typeof body?.id !== "string" || !body.id) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  const item = await prisma.gallery.update({
    where: { id: body.id },
    data: {
      ...(typeof body?.title === "string" && { title: body.title.trim() }),
      ...(body?.status !== undefined && {
        status: sanitizeStatus(body.status),
      }),
      ...(body?.order !== undefined && { order: Number(body.order) || 0 }),
    },
  });

  revalidatePath("/");
  return NextResponse.json(item);
}

export async function DELETE(req: Request) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const body = await req.json();
  if (typeof body?.id !== "string" || !body.id) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  await prisma.gallery.delete({ where: { id: body.id } });

  revalidatePath("/");
  return NextResponse.json({ success: true });
}
