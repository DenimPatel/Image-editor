import { describe, expect, it } from 'vitest'
import { crc32 } from './crc32'

const encoder = new TextEncoder()

describe('crc32', () => {
  it('matches the standard CRC-32 check vector for "123456789"', () => {
    expect(crc32(encoder.encode('123456789'))).toBe(0xcbf43926)
  })

  it('returns 0 for the empty input', () => {
    expect(crc32(new Uint8Array(0))).toBe(0)
  })

  it('matches the known value for a single zero byte', () => {
    expect(crc32(new Uint8Array([0]))).toBe(0xd202ef8d)
    expect(crc32(new Uint8Array([0, 0, 0, 0]))).toBe(0x2144df1c)
  })

  it('matches known values for non-ASCII UTF-8 input', () => {
    // 'héllo' in UTF-8 is 6 bytes (é is two); a Latin-1 mis-encoding of the
    // same string is a different byte string with a different CRC.
    expect(Array.from(encoder.encode('héllo'))).toEqual([104, 195, 169, 108, 108, 111])
    expect(crc32(encoder.encode('héllo'))).toBe(0x9e3b8236)
    expect(crc32(encoder.encode('日本語'))).toBe(0xa80b52e5)
  })

  it('matches the known value for the pangram', () => {
    expect(crc32(encoder.encode('The quick brown fox jumps over the lazy dog'))).toBe(0x414fa339)
  })
})
