import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/security";

type Context = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_req: NextRequest, { params }: Context) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const { id } = await params;

    const value = await prisma.aboutValue.findUnique({
      where: { id },
    });

    if (!value) {
      return NextResponse.json(
        { error: "Value tidak ditemukan." },
        { status: 404 },
      );
    }

    return NextResponse.json({ value });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Gagal mengambil value." },
      { status: 500 },
    );
  }
}

export async function PATCH(req: NextRequest, { params }: Context) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.aboutValue.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Value tidak ditemukan." },
        { status: 404 },
      );
    }

    const value = await prisma.aboutValue.update({
      where: { id },
      data: {
        ...(typeof body?.number === "string" && {
          number: body.number.trim(),
        }),
        ...(typeof body?.title === "string" && { title: body.title.trim() }),
        ...(typeof body?.desc === "string" && { desc: body.desc.trim() }),
        ...(body?.order !== undefined && { order: Number(body.order) || 0 }),
      },
    });

    return NextResponse.json({ value });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal update value." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const { id } = await params;

    const existing = await prisma.aboutValue.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Value tidak ditemukan." },
        { status: 404 },
      );
    }

    await prisma.aboutValue.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal hapus value." }, { status: 500 });
  }
}
