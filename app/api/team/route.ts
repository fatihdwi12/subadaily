import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const members = await prisma.team.findMany({
    where: { status: "Active" },
    orderBy: { order: "asc" },
    select: { id: true, name: true, role: true, image: true },
  });

<<<<<<< HEAD
  // ✅ Normalisasi path — pastikan selalu absolute path
  const normalized = members.map((m) => ({
    ...m,
    image: m.image
      ? m.image.startsWith("/")
        ? m.image // sudah path lengkap → pakai langsung
        : `/images/team/${m.image}` // hanya nama file → tambah prefix
=======
   const normalized = members.map((m) => ({
    ...m,
    image: m.image
      ? m.image.startsWith("/")
        ? m.image                          // sudah path lengkap → pakai langsung
        : `/images/team/${m.image}`        // hanya nama file → tambah prefix
>>>>>>> ad942ef89bf0e48872fa05e6a115fa1df5e0a7d2
      : null,
  }));

  return NextResponse.json(normalized);
}
