/**
 * The words the Photo details panel (IMP-017) shows. Formatting lives here,
 * beside the other pure `src/lib/*` helpers, so the panel stays presentation:
 * it hands over the live document facts and renders what comes back.
 *
 * Colour space deserves the care: EXIF ColorSpace defines 1 as sRGB and
 * 65535 as "uncalibrated" — in practice usually a wide-gamut space (Adobe
 * RGB from many cameras) whose writer did not name it. Saying "Adobe RGB"
 * for 65535 would be a guess dressed as a fact, so the label says what the
 * tag says and adds what it usually means.
 */

const FORMAT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
  'image/avif': 'AVIF',
  'image/tiff': 'TIFF',
  'image/gif': 'GIF',
  'image/heif': 'HEIF',
  'image/heic': 'HEIC',
  'image/bmp': 'BMP',
}

/** The format name for a source mime type, falling back to the mime itself. */
export function formatFromMime(mime: string): string {
  return FORMAT_BY_MIME[mime.toLowerCase()] ?? (mime === '' ? 'Unknown' : mime)
}

/** A byte count a person can compare: exact under a kilobyte, one decimal above. */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return 'Unknown'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * The human name for an Exif ColorSpace code. `null` means the source file
 * recorded no tag — "Not recorded", not "Unknown", because the distinction
 * is the difference between a file that is silent and a value we failed to
 * read.
 */
export function describeColourSpace(code: number | null): string {
  if (code === null) return 'Not recorded'
  if (code === 1) return 'sRGB'
  if (code === 65535) return 'Uncalibrated (often wide-gamut)'
  return `Code ${code}`
}

/** Pixel dimensions in the `4032 × 3024` shape the old toast used. */
export function formatDimensions(width: number, height: number): string {
  return `${width} × ${height}`
}
