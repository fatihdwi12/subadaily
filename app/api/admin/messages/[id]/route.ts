import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/security";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const { id } = await params;
    const body = await req.json();
    if (typeof body?.read !== "boolean") {
      return NextResponse.json({ error: "Input tidak valid." }, { status: 400 });
    }

    const message = await prisma.message.update({
      where: { id },
      data: { read: body.read },
    });
    return NextResponse.json(message);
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
    await prisma.message.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal menghapus." }, { status: 500 });
  }
}
