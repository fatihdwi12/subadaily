"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Trash2,
  GripVertical,
  Eye,
  EyeOff,
  Plus,
  Loader2,
  Film,
  ImageIcon,
} from "lucide-react";

type MediaItem = {
  id: string;
  type: string;
  filename: string;
  title: string | null;
  order: number;
  status: string;
};

export default function HeroManager() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchItems = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/hero");
    const data = await res.json();
    setItems(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const type = file.type.startsWith("video") ? "video" : "image";
    const form = new FormData();
    form.append("file", file);
    form.append("type", type);
    form.append("title", file.name.replace(/\.[^.]+$/, ""));

    setUploading(true);
    await fetch("/api/admin/hero", { method: "POST", body: form });
    await fetchItems();
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const toggleStatus = async (item: MediaItem) => {
    const newStatus = item.status === "Active" ? "Inactive" : "Active";
    await fetch(`/api/admin/hero/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    setItems((prev) =>
      prev.map((i) => (i.id === item.id ? { ...i, status: newStatus } : i)),
    );
  };

  const deleteItem = async (id: string) => {
    if (!confirm("Hapus item ini?")) return;
    await fetch(`/api/admin/hero/${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  // Drag & drop reorder
  const onDragStart = (id: string) => setDragId(id);
  const onDragOver = (e: React.DragEvent, overId: string) => {
    e.preventDefault();
    if (!dragId || dragId === overId) return;
    const reordered = [...items];
    const fromIdx = reordered.findIndex((i) => i.id === dragId);
    const toIdx = reordered.findIndex((i) => i.id === overId);
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    setItems(reordered);
  };
  const onDragEnd = async () => {
    setDragId(null);
    // Simpan urutan baru ke DB
    await Promise.all(
      items.map((item, idx) =>
        fetch(`/api/admin/hero/${item.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order: idx + 1 }),
        }),
      ),
    );
  };

  return (
    <div className="flex flex-col gap-6 p-6 md:p-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Hero Section</h1>
          <p className="mt-1 text-sm text-white/40">
            Kelola carousel gambar & video di halaman utama
          </p>
        </div>
        <label
          className={`flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-white/90 ${uploading ? "opacity-60 pointer-events-none" : ""}`}>
          {uploading ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Plus size={15} />
          )}
          {uploading ? "Mengupload..." : "Tambah Media"}
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleUpload}
          />
        </label>
      </div>

      {/* Info */}
      <div className="rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 text-xs text-white/40">
        Drag kartu untuk mengubah urutan tampil di carousel. Status{" "}
        <span className="text-emerald-400">Active</span> = tampil,{" "}
        <span className="text-white/30">Inactive</span> = disembunyikan.
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-white/20">
          <Loader2 size={24} className="animate-spin" />
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-zinc-900 py-20 text-white/20">
          <ImageIcon size={36} strokeWidth={1} />
          <p className="text-sm">Belum ada media. Upload gambar atau video.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              draggable
              onDragStart={() => onDragStart(item.id)}
              onDragOver={(e) => onDragOver(e, item.id)}
              onDragEnd={onDragEnd}
              className={`group relative flex flex-col overflow-hidden rounded-2xl border transition-all duration-200
                ${dragId === item.id ? "opacity-40 scale-95" : ""}
                ${item.status === "Active" ? "border-white/10 bg-zinc-900" : "border-white/5 bg-zinc-950 opacity-60"}`}>
              {/* Thumbnail */}
              <div className="relative aspect-video w-full overflow-hidden bg-zinc-800">
                {item.type === "video" ? (
                  <div className="flex h-full w-full items-center justify-center">
                    <Film size={32} className="text-white/20" />
                    <span className="ml-2 text-xs text-white/30">
                      {item.filename}
                    </span>
                  </div>
                ) : (
                  <Image
                    src={`/images/hero/${item.filename}`}
                    alt={item.title ?? ""}
                    fill
                    className="object-cover"
                  />
                )}

                {/* Overlay actions */}
                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/60 opacity-0 transition group-hover:opacity-100">
                  <button
                    onClick={() => toggleStatus(item)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 backdrop-blur hover:bg-white/20 transition"
                    title={
                      item.status === "Active" ? "Sembunyikan" : "Aktifkan"
                    }>
                    {item.status === "Active" ? (
                      <Eye size={15} className="text-white" />
                    ) : (
                      <EyeOff size={15} className="text-white/50" />
                    )}
                  </button>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-red-900/40 backdrop-blur hover:bg-red-900/70 transition"
                    title="Hapus">
                    <Trash2 size={15} className="text-red-400" />
                  </button>
                </div>

                {/* Order badge */}
                <div className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs font-bold text-white backdrop-blur">
                  {idx + 1}
                </div>

                {/* Type badge */}
                <div className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white/60 backdrop-blur">
                  {item.type === "video" ? "Video" : "Gambar"}
                </div>
              </div>

              {/* Card Footer */}
              <div className="flex items-center gap-3 px-4 py-3">
                <GripVertical
                  size={16}
                  className="shrink-0 cursor-grab text-white/20 active:cursor-grabbing"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-white/70">
                    {item.title || item.filename}
                  </p>
                  <p className="text-xs text-white/30">{item.filename}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                    item.status === "Active"
                      ? "bg-emerald-900/40 text-emerald-400"
                      : "bg-white/5 text-white/20"
                  }`}>
                  {item.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
