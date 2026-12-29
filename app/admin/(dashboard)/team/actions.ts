"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/security";

export async function createMember(data: {
  name: string;
  role: string;
  image: string | null;
  order: number;
}) {
  const session = await requireAdminSession();
  if (!session) return { success: false, member: null };

  try {
    const name = data.name?.trim();
    const role = data.role?.trim();
    if (!name || !role) return { success: false, member: null };

    const member = await prisma.team.create({
      data: {
        name,
        role,
        image: data.image ?? null,
        order: Number.isFinite(data.order) ? data.order : 0,
        status: "Active",
      },
    });
    revalidatePath("/");
    revalidatePath("/admin/team");
    return { success: true, member };
  } catch {
    return { success: false, member: null };
  }
}

export async function updateMember(
  id: string,
  data: { name: string; role: string; image: string | null },
) {
  const session = await requireAdminSession();
  if (!session) return { success: false, member: null };

  try {
    const name = data.name?.trim();
    const role = data.role?.trim();
    if (!name || !role) return { success: false, member: null };

    const member = await prisma.team.update({
      where: { id },
      data: { name, role, image: data.image ?? null },
    });
    revalidatePath("/");
    revalidatePath("/admin/team");
    return { success: true, member };
  } catch {
    return { success: false, member: null };
  }
}

export async function deleteMember(id: string) {
  const session = await requireAdminSession();
  if (!session) return { success: false };

  try {
    await prisma.team.delete({ where: { id } });
    revalidatePath("/");
    revalidatePath("/admin/team");
    return { success: true };
  } catch {
    return { success: false };
  }
}
