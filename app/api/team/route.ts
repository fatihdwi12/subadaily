import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const members = await prisma.team.findMany({
    where: { status: "Active" },
    orderBy: { order: "asc" },
    select: { id: true, name: true, role: true, image: true },
  });

  // ✅ Normalisasi path — pastikan selalu absolute path
  const normalized = members.map((m) => ({
    ...m,
    image: m.image
      ? m.image.startsWith("/")
        ? m.image // sudah path lengkap → pakai langsung
        : `/images/team/${m.image}` // hanya nama file → tambah prefix
      : null,
  }));

  return NextResponse.json(normalized);
}
