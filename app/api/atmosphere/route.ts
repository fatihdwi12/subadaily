import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin, sanitizeStatus, isValidSlug } from "@/lib/security";

export async function GET() {
  const data = await prisma.atmosphere.findMany({
    orderBy: { date: "desc" },
  });

  return NextResponse.json(data, {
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
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const description =
    typeof body?.description === "string" ? body.description.trim() : "";
  const image = typeof body?.image === "string" ? body.image.trim() : "";
  const slug = typeof body?.slug === "string" ? body.slug.trim() : "";

  if (!title || !description || !image || !isValidSlug(slug)) {
    return NextResponse.json(
      { error: "Semua field wajib diisi dengan format yang valid." },
      { status: 400 },
    );
  }

  const item = await prisma.atmosphere.create({
    data: {
      title,
      description,
      image,
      slug,
      status: sanitizeStatus(body?.status),
      date: body?.date ? new Date(body.date) : new Date(),
    },
  });

  revalidatePath("/");
  revalidatePath("/atmosphere");
  revalidatePath("/admin/atmosphere");

  return NextResponse.json(item, { status: 201 });
}
