import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/security";

export async function POST(req: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const body = await req.json();
    const number = typeof body?.number === "string" ? body.number.trim() : "";
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const desc = typeof body?.desc === "string" ? body.desc.trim() : "";
    const order = Number.isFinite(Number(body?.order)) ? Number(body.order) : 0;

    if (!number || !title || !desc) {
      return NextResponse.json(
        { error: "Semua field wajib diisi." },
        { status: 400 },
      );
    }

    const value = await prisma.aboutValue.create({
      data: { number, title, desc, order },
    });
    return NextResponse.json({ value }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal." }, { status: 500 });
  }
}
