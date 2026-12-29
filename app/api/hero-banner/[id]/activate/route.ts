// app/api/hero-banner/[id]/activate/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/security";

export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  const { id } = await params;

  try {
    const target = await prisma.heroBanner.findUnique({
      where: { id },
    });

    if (!target) {
      return NextResponse.json(
        { error: "Banner tidak ditemukan." },
        { status: 404 },
      );
    }

    await prisma.$transaction([
      prisma.heroBanner.updateMany({
        where: { page: target.page },
        data: { status: "Inactive" },
      }),
      prisma.heroBanner.update({
        where: { id },
        data: { status: "Active" },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Terjadi kesalahan." }, { status: 500 });
  }
}
