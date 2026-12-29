import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mkdir, writeFile, chmod } from "fs/promises";
import path from "path";
import crypto from "crypto";
import {
  requireAdmin,
  isAllowedHeroPage,
  validateUploadFile,
  safeUnlink,
} from "@/lib/security";

// ── GET — ambil banner aktif ──────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const rawPage = req.nextUrl.searchParams.get("page") || "our-team";
  const page = isAllowedHeroPage(rawPage) ? rawPage : "our-team";
  const banner = await prisma.heroBanner.findFirst({
    where: { page, status: "Active" },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ image: banner?.image ?? null });
}

// ── POST — upload banner baru ─────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const form = await req.formData();
    const rawPage = (form.get("page") as string) || "our-team";
    if (!isAllowedHeroPage(rawPage)) {
      return NextResponse.json({ error: "Halaman tidak valid." }, { status: 400 });
    }

    const validated = await validateUploadFile(form.get("file"), {
      allowImage: true,
      allowVideo: false,
      maxImageBytes: 5 * 1024 * 1024,
    });
    if (!validated.ok) {
      return NextResponse.json(
        { error: validated.error },
        { status: validated.status },
      );
    }

    const filename = `hero-${rawPage}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${validated.ext}`;
    const uploadDir = path.join(process.cwd(), "public", "images", "hero");
    await mkdir(uploadDir, { recursive: true });
    const filePath = path.join(uploadDir, filename);
    await writeFile(filePath, validated.buffer);
    await chmod(filePath, 0o644);

    await prisma.heroBanner.updateMany({
      where: { page: rawPage },
      data: { status: "Inactive" },
    });

    const banner = await prisma.heroBanner.create({
      data: {
        page: rawPage,
        image: `/images/hero/${filename}`,
        status: "Active",
      },
    });

    revalidatePath("/our-team");
    revalidatePath("/about");
    revalidatePath("/");

    return NextResponse.json({ banner }, { status: 201 });
  } catch (error) {
    console.error("HERO BANNER POST ERROR:", error);
    return NextResponse.json(
      { error: "Gagal upload banner." },
      { status: 500 },
    );
  }
}

// ── DELETE ────────────────────────────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  const authResult = await requireAdmin();
  if (!authResult.authenticated) return authResult.response;

  try {
    const { id } = await req.json();
    if (typeof id !== "string" || !id) {
      return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
    }

    const banner = await prisma.heroBanner.findUnique({ where: { id } });
    if (banner?.image) {
      await safeUnlink(
        path.join(process.cwd(), "public", "images", "hero"),
        banner.image,
      );
    }
    await prisma.heroBanner.delete({ where: { id } });

    revalidatePath("/our-team");
    revalidatePath("/about");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("HERO BANNER DELETE ERROR:", error);
    return NextResponse.json({ error: "Gagal hapus." }, { status: 500 });
  }
}
