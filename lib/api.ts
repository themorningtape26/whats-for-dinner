"use client";

import { getState } from "./store";

export async function postJSON<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-app-passcode": getState().passcode,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) throw new Error("Passcode needed. Add it in Settings.");
    if (res.status === 413) throw new Error("Those images are too big together. Try fewer screenshots.");
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

/** Shrink a photo before upload so it stays well under Vercel's 4.5 MB request limit. */
export async function photoToDataUrl(file: File, max = 1600, quality = 0.85): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}
