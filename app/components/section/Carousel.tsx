import { prisma } from "@/lib/prisma";
import CarouselClient from "./CarouselClient";

export default async function Carousel() {
  const items = await prisma.carouselItem.findMany({
    where: { status: "Active" },
    orderBy: { order: "asc" },
  });

  const mediaItems = items.map((item) => ({
    id: item.id,
    type: item.type as "image" | "video",
    src:
      item.type === "video"
        ? `/videos/${item.filename}`
        : `/images/hero/${item.filename}`,
    alt: item.title ?? "Suba Daily",
  }));

  return <CarouselClient items={mediaItems} />;
}
