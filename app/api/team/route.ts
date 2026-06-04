import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const members = await prisma.team.findMany({
    where: { status: "Active" },
    orderBy: { order: "asc" },
    select: { id: true, name: true, role: true, image: true },
  });

  const normalized = members.map((m) => ({
    ...m,
    image: m.image
      ? m.image.startsWith("/")
        ? m.image
        : `/images/team/${m.image}`
      : null,
  }));

  return NextResponse.json(normalized);
}
