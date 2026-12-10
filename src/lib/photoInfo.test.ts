import { describe, expect, it } from 'vitest'
import { describeColourSpace, formatDimensions, formatFileSize, formatFromMime } from './photoInfo'

describe('formatFromMime', () => {
  it('names the formats the import screen accepts', () => {
    expect(formatFromMime('image/jpeg')).toBe('JPEG')
    expect(formatFromMime('image/png')).toBe('PNG')
    expect(formatFromMime('image/webp')).toBe('WebP')
    expect(formatFromMime('image/avif')).toBe('AVIF')
    expect(formatFromMime('image/heic')).toBe('HEIC')
  })

  it('falls back to the mime itself rather than guessing', () => {
    expect(formatFromMime('image/x-weird')).toBe('image/x-weird')
    expect(formatFromMime('')).toBe('Unknown')
  })
})

describe('formatFileSize', () => {
  it('is exact below a kilobyte', () => {
    expect(formatFileSize(0)).toBe('0 B')
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(1023)).toBe('1023 B')
  })

  it('promotes to KB and MB with one decimal', () => {
    expect(formatFileSize(1024)).toBe('1.0 KB')
    expect(formatFileSize(1536)).toBe('1.5 KB')
    expect(formatFileSize(1024 * 1024)).toBe('1.0 MB')
    expect(formatFileSize(Math.round(2.5 * 1024 * 1024))).toBe('2.5 MB')
  })

  it('refuses nonsense counts instead of printing them', () => {
    expect(formatFileSize(-1)).toBe('Unknown')
    expect(formatFileSize(Number.NaN)).toBe('Unknown')
  })
})

describe('describeColourSpace', () => {
  it('names sRGB and the uncalibrated code honestly', () => {
    expect(describeColourSpace(1)).toBe('sRGB')
    expect(describeColourSpace(65535)).toBe('Uncalibrated (often wide-gamut)')
  })

  it('distinguishes an unrecorded tag from an unreadable one', () => {
    expect(describeColourSpace(null)).toBe('Not recorded')
    expect(describeColourSpace(42)).toBe('Code 42')
  })
})

describe('formatDimensions', () => {
  it('uses the multiplication sign the toast used', () => {
    expect(formatDimensions(4032, 3024)).toBe('4032 × 3024')
  })
})
