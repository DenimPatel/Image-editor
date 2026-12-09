import type { ExportProof } from '../../lib/metadata/proof'
import styles from './tools.module.css'

const FORMAT_LABEL: Record<ExportProof['format'], string> = {
  jpeg: 'JPEG',
  png: 'PNG',
  webp: 'WebP',
  avif: 'AVIF',
  pdf: 'PDF',
}

/**
 * What the produced file itself says (IMP-116): format, pixel dimensions
 * and density read back out of the encoded bytes after a real encode —
 * so the sheet shows a measurement, not the settings it was fed with.
 * Absent values are worded ("could not be read", the AVIF read-only
 * note), never `0` or blank.
 */
export function ExportProofStrip({ proof }: { proof: ExportProof }) {
  const dimensions =
    proof.width !== null && proof.height !== null
      ? `${proof.width} × ${proof.height} px`
      : 'dimensions could not be read from the file'
  const density = proof.dpi !== null ? `${proof.dpi} DPI` : (proof.dpiNote ?? 'density not stored')
  return (
    <p role="status" aria-label="Export proof" className={styles.hint}>
      Verified from the file: {FORMAT_LABEL[proof.format]} · {dimensions} · {density}
    </p>
  )
}
