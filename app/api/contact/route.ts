import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendContactNotification } from "@/lib/mailer";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isValidEmail } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limitResult = checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
    if (!limitResult.allowed) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan. Coba lagi beberapa menit lagi." },
        {
          status: 429,
          headers: { "Retry-After": String(limitResult.retryAfterSeconds) },
        },
      );
    }

    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const message =
      typeof body?.message === "string" ? body.message.trim() : "";

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Semua field wajib diisi." },
        { status: 400 },
      );
    }

    if (name.length > 100 || message.length > 5000 || !isValidEmail(email)) {
      return NextResponse.json(
        { error: "Format input tidak valid atau terlalu panjang." },
        { status: 400 },
      );
    }

    const msg = await prisma.message.create({
      data: { name, email, content: message },
    });

    // Kirim notifikasi email ke pengelola (non-blocking)
    sendContactNotification({ name, email, message }).catch((err) =>
      console.error("Gagal kirim email notifikasi:", err),
    );

    return NextResponse.json({ id: msg.id }, { status: 201 });
  } catch (error) {
    console.error("CONTACT POST ERROR:", error);
    return NextResponse.json(
      { error: "Gagal mengirim pesan." },
      { status: 500 },
    );
  }
}
