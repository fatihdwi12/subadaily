"use server";

import { prisma } from "@/lib/prisma";
import path from "path";
import { revalidatePath } from "next/cache";
import { requireAdminSession, safeUnlink } from "@/lib/security";

export async function createBanner(filename: string, order: number) {
  const session = await requireAdminSession();
  if (!session) return { success: false, banner: null };

  try {
    const safeFilename = path.basename(filename);
    const banner = await prisma.banner.create({
      data: {
        filename: safeFilename,
        order: Number.isFinite(order) ? order : 0,
        status: "Active",
      },
    });
    revalidatePath("/");
    revalidatePath("/admin/banner");
    return { success: true, banner };
  } catch {
    return { success: false, banner: null };
  }
}

export async function deleteBanner(id: string, filename: string) {
  const session = await requireAdminSession();
  if (!session) return { success: false };

  try {
    const existing = await prisma.banner.findUnique({ where: { id } });
    if (!existing) return { success: false };

    await prisma.banner.delete({ where: { id } });
    await safeUnlink(
      path.join(process.cwd(), "public", "videos"),
      existing.filename || filename,
    );
    revalidatePath("/");
    revalidatePath("/admin/banner");
    return { success: true };
  } catch {
    return { success: false };
  }
}

export async function toggleBannerStatus(id: string) {
  const session = await requireAdminSession();
  if (!session) return { success: false, banner: null };

  try {
    const banner = await prisma.banner.findUnique({ where: { id } });
    if (!banner) return { success: false, banner: null };
    const updated = await prisma.banner.update({
      where: { id },
      data: { status: banner.status === "Active" ? "Inactive" : "Active" },
    });
    revalidatePath("/");
    revalidatePath("/admin/banner");
    return { success: true, banner: updated };
  } catch {
    return { success: false, banner: null };
  }
}

export async function reorderBanner(items: { id: string; order: number }[]) {
  const session = await requireAdminSession();
  if (!session) return { success: false };

  try {
    await Promise.all(
      items.map((item) =>
        prisma.banner.update({
          where: { id: item.id },
          data: { order: Number(item.order) || 0 },
        }),
      ),
    );
    revalidatePath("/");
    revalidatePath("/admin/banner");
    return { success: true };
  } catch {
    return { success: false };
  }
}
