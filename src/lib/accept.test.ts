import { describe, expect, it } from 'vitest'
import {
  ACCEPT_ATTR,
  ACCEPTED_IMAGE_TYPES,
  acceptedFormatsLabel,
  describeDecodeFailure,
  describeOversized,
  describeSampleFailure,
  describeUnsupported,
  isHeic,
  MAX_INPUT_BYTES,
} from './accept'

function file(name: string, type: string, size = 1024): File {
  return { name, type, size } as File
}

describe('isHeic', () => {
  it('recognises HEIC by type or by extension', () => {
    expect(isHeic('image/heic', 'photo.jpg')).toBe(true)
    expect(isHeic('image/heif-sequence', 'photo.jpg')).toBe(true)
    expect(isHeic('', 'IMG_0042.HEIC')).toBe(true)
    expect(isHeic('', 'clip.mov')).toBe(false)
    expect(isHeic('image/jpeg', 'photo.jpg')).toBe(false)
  })
})

describe('describeUnsupported', () => {
  it('explains HEIC differently from an unknown type', () => {
    const heic = describeUnsupported(file('photo.heic', 'image/heic'))
    expect(heic).toContain('HEIC/HEIF')
    expect(describeUnsupported(file('thing.bin', 'application/octet-stream'))).toContain(
      'isn’t supported',
    )
    expect(describeUnsupported(file('photo.raw', 'image/x-raw'))).not.toBe(heic)
  })

  it('IMP-117: HEIC is still refused, as a browser limitation with named remedies', () => {
    const heic = describeUnsupported(file('IMG_0042.heic', 'image/heic'))
    expect(heic).not.toBeNull()
    expect(heic).toContain('Your browser can’t decode HEIC/HEIF')
    expect(heic).toContain('iPhone Photos')
    expect(heic).toContain('Preview')
    expect(heic).toContain('save as JPEG')
    expect(heic).toContain('drop the result straight back')
    // The accepted list it ends with is the derived one (below).
    expect(heic).toContain(acceptedFormatsLabel())
  })

  it('IMP-117: the format label cannot diverge from ACCEPTED_IMAGE_TYPES', () => {
    const expectedByType: Record<string, string> = {
      'image/jpeg': 'JPEG',
      'image/jpg': 'JPEG',
      'image/png': 'PNG',
      'image/webp': 'WebP',
      'image/avif': 'AVIF',
      'image/gif': 'GIF',
      'image/bmp': 'BMP',
      'image/tiff': 'TIFF',
    }
    const expected = [
      ...new Set(
        [...ACCEPTED_IMAGE_TYPES].map((type) => {
          const label = expectedByType[type]
          // An accepted type with no label above fails here, on purpose:
          // adding a format means naming it, in this test and in accept.ts.
          if (!label) throw new Error(`no expected label for accepted type ${type}`)
          return label
        }),
      ),
    ].join(', ')
    expect(acceptedFormatsLabel()).toBe(expected)
    // And the picker attribute advertises exactly the same set.
    expect(new Set(ACCEPT_ATTR.split(','))).toEqual(ACCEPTED_IMAGE_TYPES)
  })

  it('accepts every format the input advertises', () => {
    for (const type of ACCEPT_ATTR.split(',')) {
      expect(describeUnsupported(file('photo', type))).toBeNull()
    }
  })

  it('D7-F03: refuses a file too large to decode, before anything is read', () => {
    const result = describeUnsupported(file('huge.jpg', 'image/jpeg', MAX_INPUT_BYTES + 1))
    expect(result).toBe(describeOversized(MAX_INPUT_BYTES + 1))
    expect(result).toContain('256 MB')
    expect(result).not.toMatch(/256\.00/)
    expect(describeUnsupported(file('ok.jpg', 'image/jpeg', MAX_INPUT_BYTES))).toBeNull()
  })
})

describe('import failure wording (IMP-029)', () => {
  it('a corrupt decode names the file, the likely cause and the next step', () => {
    const message = describeDecodeFailure(
      file('broken.jpg', 'image/jpeg'),
      new Error('decode boom'),
    )
    expect(message).toContain('broken.jpg')
    expect(message).toContain('corrupt or truncated')
    expect(message).toContain('different copy')
  })

  it('the too-many-pixels refusal keeps its own precise message', () => {
    const tooLarge = new Error('too many pixels')
    tooLarge.name = 'ImageTooLargeError'
    expect(describeDecodeFailure(file('huge.jpg', 'image/jpeg'), tooLarge)).toBe('too many pixels')
  })

  it('a sample download failure names the connection remedy; a decode failure names a different sample', () => {
    expect(describeSampleFailure('Sample 1', new TypeError('Failed to fetch'))).toContain(
      'check your connection',
    )
    expect(describeSampleFailure('Sample 1', new Error('HTTP 404'))).toContain(
      'tap the sample again',
    )
    expect(describeSampleFailure('Sample 1', new Error('not an image'))).toContain(
      'different sample',
    )
  })
})
