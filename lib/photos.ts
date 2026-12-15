import "server-only";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB, phone photos fit easily.
const MAX_INPUT_PIXELS = 50_000_000;
const MAX_EDGE = 2048; // Enough for redesign models; keeps storage and AI costs down.
const ACCEPTED = new Set(["jpeg", "png", "webp", "heif"]);

export type PhotoErrorCode = "empty" | "toolarge" | "unreadable";
export class PhotoError extends Error {
  constructor(public code: PhotoErrorCode) {
    super(code);
  }
}

// Re-encodes the upload as a JPEG: turned upright, at most 2048 px on the long
// edge, and with ALL metadata dropped (GPS location, camera, owner name).
// sharp drops metadata unless told to keep it.
export async function processPhoto(input: Uint8Array): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  if (input.byteLength === 0) throw new PhotoError("empty");
  if (input.byteLength > MAX_UPLOAD_BYTES) throw new PhotoError("toolarge");
  let format: string | undefined;
  try {
    format = (await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata()).format;
  } catch {
    throw new PhotoError("unreadable");
  }
  if (!format || !ACCEPTED.has(format)) throw new PhotoError("unreadable");
  try {
    const { data, info } = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
    return { bytes: new Uint8Array(data), width: info.width, height: info.height };
  } catch {
    throw new PhotoError("unreadable");
  }
}
