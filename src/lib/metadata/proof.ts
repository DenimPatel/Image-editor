import type { ExportFormat } from '../../model/types'
import { avifCanCarryDpi, walkBoxes } from './avif'
import { readOutputDpi } from './dpi'
import { walkJpeg } from './jpeg'
import { readU32 } from './png'
import { canvasSize, walkRiff } from './webp'

/**
 * Read-back proof for an export (IMP-116): what the produced bytes
 * themselves say, decoded from their headers — never the settings that
 * produced them. A hand-built file whose header disagrees with the
 * settings proves the strip shows the header (see `proof.test.ts`).
 */

export type ExportProof = {
  format: ExportFormat
  width: number | null
  height: number | null
  /** Density in DPI when the bytes carry a readable one; null when they do not. */
  dpi: number | null
  /**
   * Why there is no density number, in words. Always present alongside a
   * null `dpi` so the strip never prints `0`, `undefined` or a blank.
   */
  dpiNote: string | null
}

function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24) return null
  // PNG signature then IHDR length+type: width at 16, height at 20, big-endian.
  return { width: readU32(bytes, 16), height: readU32(bytes, 20) }
}

function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  const walk = walkJpeg(bytes)
  if (!walk.ok) return null
  for (const part of walk.parts) {
    if (part.kind !== 'segment') continue
    if (part.marker !== 0xc0 && part.marker !== 0xc1 && part.marker !== 0xc2) continue
    // SOF payload: precision(1) height(2 BE) width(2 BE) components…
    if (part.dataStart + 5 > bytes.length) return null
    const height = (bytes[part.dataStart + 1] << 8) | bytes[part.dataStart + 2]
    const width = (bytes[part.dataStart + 3] << 8) | bytes[part.dataStart + 4]
    return { width, height }
  }
  return null
}

function webpSize(bytes: Uint8Array): { width: number; height: number } | null {
  const walk = walkRiff(bytes)
  if (!walk.ok) return null
  return canvasSize(walk.chunks, bytes)
}

function avifSize(bytes: Uint8Array): { width: number; height: number } | null {
  const meta = walkBoxes(bytes, 0, bytes.length).find((box) => box.type === 'meta')
  if (!meta) return null
  // meta body starts with version/flags (4 bytes), then children; ispe sits
  // under iprp > ipco: version/flags(4) + width u32 + height u32.
  const iprp = walkBoxes(bytes, meta.bodyStart + 4, meta.end).find((box) => box.type === 'iprp')
  if (!iprp) return null
  const ipco = walkBoxes(bytes, iprp.bodyStart, iprp.end).find((box) => box.type === 'ipco')
  if (!ipco) return null
  const ispe = walkBoxes(bytes, ipco.bodyStart, ipco.end).find((box) => box.type === 'ispe')
  if (!ispe || ispe.bodyStart + 12 > bytes.length) return null
  return { width: readU32(bytes, ispe.bodyStart + 4), height: readU32(bytes, ispe.bodyStart + 8) }
}

export function readExportProof(format: ExportFormat, bytes: Uint8Array): ExportProof {
  const size =
    format === 'png'
      ? pngSize(bytes)
      : format === 'jpeg'
        ? jpegSize(bytes)
        : format === 'webp'
          ? webpSize(bytes)
          : format === 'avif'
            ? avifSize(bytes)
            : null
  const dpi = readOutputDpi(format, bytes)
  let dpiNote: string | null = null
  if (dpi === null) {
    dpiNote =
      format === 'avif' && !avifCanCarryDpi(bytes)
        ? 'AVIF density is read-only here: the encoder does not write it, so none was stamped.'
        : 'No density is stored in this file.'
  }
  return { format, width: size?.width ?? null, height: size?.height ?? null, dpi, dpiNote }
}
