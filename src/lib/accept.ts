import { convertBytes } from './format'

export const ACCEPTED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/bmp',
  'image/tiff',
])

export const ACCEPT_ATTR = [...ACCEPTED_IMAGE_TYPES].join(',')

const FORMAT_LABELS: Record<string, string> = {
  'image/jpeg': 'JPEG',
  'image/jpg': 'JPEG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
  'image/avif': 'AVIF',
  'image/gif': 'GIF',
  'image/bmp': 'BMP',
  'image/tiff': 'TIFF',
}

/**
 * The accepted formats as one human list, derived from
 * `ACCEPTED_IMAGE_TYPES` so the refusal copy, the drop zone and the file
 * picker can never disagree about what opens here (IMP-117). A mime type
 * added to the set without a label here falls back to its subtype,
 * upper-cased — and the divergence test in `accept.test.ts` fails until
 * someone gives it a proper name.
 */
export function acceptedFormatsLabel(): string {
  const labels = [...ACCEPTED_IMAGE_TYPES].map(
    (type) => FORMAT_LABELS[type] ?? type.replace(/^image\//, '').toUpperCase(),
  )
  return [...new Set(labels)].join(', ')
}

/**
 * Encoded-size ceiling, checked before anything is decoded. Pixel count is
 * bounded separately, against the probed canvas area, in `lib/decode.ts` —
 * bytes and pixels fail differently (a huge PNG, a small but enormous TIFF).
 */
export const MAX_INPUT_BYTES = 256 * 1024 * 1024

export const SAMPLE_IMAGES = [
  { file: 'pexels-cesar-o-neill-26650613-34630144.jpg', label: 'Sample 1' },
  { file: 'pexels-h-ng-quang-official-647624701-39127354.jpg', label: 'Sample 2' },
  { file: 'pexels-lucasrvimieiro-16216147.jpg', label: 'Sample 3' },
]

export function isHeic(type: string, name: string): boolean {
  return /heic|heif/i.test(type) || /\.(heic|heif)$/i.test(name)
}

export function describeOversized(bytes: number, limit = MAX_INPUT_BYTES): string {
  return `That file is ${convertBytes(bytes)} — this editor works with files up to ${convertBytes(limit)}.`
}

export function describeUnsupported(file: File): string | null {
  if (isHeic(file.type, file.name)) {
    return (
      `Your browser can’t decode HEIC/HEIF photos, so this editor can’t open that file yet. ` +
      `In iPhone Photos, share or export it as JPEG — on a Mac, open it in Preview and save as JPEG — ` +
      `then drop the result straight back here. This editor opens ${acceptedFormatsLabel()}.`
    )
  }
  if (file.type && !ACCEPTED_IMAGE_TYPES.has(file.type)) {
    return `That file type (${file.type || 'unknown'}) isn’t supported. Try ${acceptedFormatsLabel()}.`
  }
  if (file.size > MAX_INPUT_BYTES) {
    return describeOversized(file.size)
  }
  return null
}
