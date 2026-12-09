import { describe, expect, it } from 'vitest'
import { setPngDpi } from './dpi'
import { readExportProof } from './proof'

/** A PNG whose IHDR declares `width`×`height` — the header IS the fixture. */
function pngBytes(width: number, height: number): Uint8Array {
  const bytes = new Uint8Array(45)
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0)
  const view = new DataView(bytes.buffer)
  view.setUint32(8, 13)
  bytes.set([0x49, 0x48, 0x44, 0x52], 12) // IHDR
  view.setUint32(16, width)
  view.setUint32(20, height)
  // IEND (length 0, type, CRC AE426082) — walkPng requires terminating IEND.
  bytes.set([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82], 33)
  return bytes
}

/** SOI + one SOF0 segment declaring `width`×`height`, then EOI. */
function jpegBytes(width: number, height: number): Uint8Array {
  return new Uint8Array([
    0xff,
    0xd8,
    0xff,
    0xc0,
    0x00,
    0x11,
    0x08,
    (height >> 8) & 0xff,
    height & 0xff,
    (width >> 8) & 0xff,
    width & 0xff,
    0x03,
    0x01,
    0x22,
    0x00,
    0x02,
    0x11,
    0x01,
    0x03,
    0x11,
    0x01,
    0xff,
    0xd9,
  ])
}

function riffChunk(type: string, payload: number[]): number[] {
  const size = payload.length
  return [
    ...type.split('').map((c) => c.charCodeAt(0)),
    size & 0xff,
    (size >> 8) & 0xff,
    (size >> 16) & 0xff,
    (size >> 24) & 0xff,
    ...payload,
    ...(size % 2 === 1 ? [0] : []),
  ]
}

/** A VP8X WebP declaring `width`×`height` (minus-one 24-bit fields). */
function webpBytes(width: number, height: number): Uint8Array {
  const vp8x = [
    0x00,
    0x00,
    0x00,
    0x00,
    (width - 1) & 0xff,
    ((width - 1) >> 8) & 0xff,
    ((width - 1) >> 16) & 0xff,
    (height - 1) & 0xff,
    ((height - 1) >> 8) & 0xff,
    ((height - 1) >> 16) & 0xff,
  ]
  const body = [...riffChunk('VP8X', vp8x)]
  const riffBody = [0x57, 0x45, 0x42, 0x50, ...body]
  return new Uint8Array([
    0x52,
    0x49,
    0x46,
    0x46,
    riffBody.length & 0xff,
    (riffBody.length >> 8) & 0xff,
    (riffBody.length >> 16) & 0xff,
    (riffBody.length >> 24) & 0xff,
    ...riffBody,
  ])
}

function box(type: string, payload: number[]): number[] {
  const size = payload.length + 8
  return [
    (size >>> 24) & 0xff,
    (size >>> 16) & 0xff,
    (size >>> 8) & 0xff,
    size & 0xff,
    ...type.split('').map((c) => c.charCodeAt(0)),
    ...payload,
  ]
}

/** A minimal AVIF: ftyp + meta>iprp>ipco>ispe declaring the size. */
function avifBytes(width: number, height: number): Uint8Array {
  const u32 = (n: number) => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]
  const ispe = box('ispe', [0, 0, 0, 0, ...u32(width), ...u32(height)])
  const ipco = box('ipco', ispe)
  const iprp = box('iprp', ipco)
  const meta = box('meta', [0, 0, 0, 0, ...iprp])
  const ftyp = box('ftyp', [
    ...'avif'.split('').map((c) => c.charCodeAt(0)),
    0,
    0,
    0,
    0,
    ...'avif'.split('').map((c) => c.charCodeAt(0)),
  ])
  return new Uint8Array([...ftyp, ...meta])
}

describe('readExportProof', () => {
  it('reads PNG dimensions from the IHDR, whatever the settings claim (anti-vacuity)', () => {
    const proof = readExportProof('png', pngBytes(800, 600))
    expect(proof.format).toBe('png')
    expect(proof.width).toBe(800)
    expect(proof.height).toBe(600)
  })

  it('reads the DPI the pHYs chunk carries, not the requested one', () => {
    const stamped = setPngDpi(pngBytes(800, 600), 300)
    const proof = readExportProof('png', stamped)
    expect(proof.dpi).toBe(300)
    expect(proof.dpiNote).toBeNull()
  })

  it('reads JPEG SOF dimensions', () => {
    const proof = readExportProof('jpeg', jpegBytes(4032, 3024))
    expect(proof.width).toBe(4032)
    expect(proof.height).toBe(3024)
  })

  it('reads WebP VP8X dimensions', () => {
    const proof = readExportProof('webp', webpBytes(1024, 768))
    expect(proof.width).toBe(1024)
    expect(proof.height).toBe(768)
  })

  it('reads AVIF ispe dimensions and reports density as read-only', () => {
    const proof = readExportProof('avif', avifBytes(1920, 1080))
    expect(proof.width).toBe(1920)
    expect(proof.height).toBe(1080)
    expect(proof.dpi).toBeNull()
    expect(proof.dpiNote).toContain('read-only')
  })

  it('says so in words when nothing can be read, never a bare null row', () => {
    const proof = readExportProof('png', new Uint8Array([1, 2, 3]))
    expect(proof.width).toBeNull()
    expect(proof.height).toBeNull()
    expect(proof.dpi).toBeNull()
    expect(proof.dpiNote).toContain('No density')
  })
})
