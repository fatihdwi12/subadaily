import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/security";

export async function POST(req: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const body = await req.json();
    const data = {
      ...(typeof body?.tagline === "string" && {
        tagline: body.tagline.trim(),
      }),
      ...(typeof body?.intro1 === "string" && { intro1: body.intro1.trim() }),
      ...(typeof body?.intro2 === "string" && { intro2: body.intro2.trim() }),
      ...(typeof body?.stat1Number === "string" && {
        stat1Number: body.stat1Number.trim(),
      }),
      ...(typeof body?.stat1Label === "string" && {
        stat1Label: body.stat1Label.trim(),
      }),
      ...(typeof body?.stat2Number === "string" && {
        stat2Number: body.stat2Number.trim(),
      }),
      ...(typeof body?.stat2Label === "string" && {
        stat2Label: body.stat2Label.trim(),
      }),
      ...(typeof body?.stat3Number === "string" && {
        stat3Number: body.stat3Number.trim(),
      }),
      ...(typeof body?.stat3Label === "string" && {
        stat3Label: body.stat3Label.trim(),
      }),
      ...(typeof body?.stat4Number === "string" && {
        stat4Number: body.stat4Number.trim(),
      }),
      ...(typeof body?.stat4Label === "string" && {
        stat4Label: body.stat4Label.trim(),
      }),
    };

    const existing = await prisma.aboutContent.findFirst();
    const content = existing
      ? await prisma.aboutContent.update({
          where: { id: existing.id },
          data,
        })
      : await prisma.aboutContent.create({ data });
    return NextResponse.json(content);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal menyimpan." }, { status: 500 });
  }
}
