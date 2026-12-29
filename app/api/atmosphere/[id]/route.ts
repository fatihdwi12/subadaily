import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin, sanitizeStatus, isValidSlug } from "@/lib/security";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  const body = await req.json();
  if (body?.slug !== undefined && !isValidSlug(body.slug)) {
    return NextResponse.json({ error: "Slug tidak valid." }, { status: 400 });
  }

  const item = await prisma.atmosphere.update({
    where: { id: numId },
    data: {
      ...(typeof body?.title === "string" && { title: body.title.trim() }),
      ...(typeof body?.description === "string" && {
        description: body.description.trim(),
      }),
      ...(typeof body?.image === "string" && { image: body.image.trim() }),
      ...(typeof body?.slug === "string" && { slug: body.slug.trim() }),
      ...(body?.status !== undefined && {
        status: sanitizeStatus(body.status),
      }),
      ...(body?.date ? { date: new Date(body.date) } : {}),
    },
  });

  revalidatePath("/");
  revalidatePath("/atmosphere");
  revalidatePath("/admin/atmosphere");

  return NextResponse.json(item);
}

export async function DELETE(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }

  await prisma.atmosphere.delete({ where: { id: numId } });

  revalidatePath("/");
  revalidatePath("/atmosphere");
  revalidatePath("/admin/atmosphere");

  return NextResponse.json({ success: true });
}
