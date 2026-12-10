import { cachedRect } from '../../lib/layoutRect'
import { useGesture } from '@use-gesture/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { SHEET_HEIGHTS } from '../controls/sheetHeights'
import { useIsInspector } from '../ui/useMediaQuery'
import { createDrawLayer, defaultTransform, isDraggableLayer } from '../../features/layers/factory'
import { useRenderLoop } from '../../hooks/useRenderLoop'
import type { DrawLayer, Layer } from '../../model/types'
import {
  addLayerToDoc,
  beginInteraction,
  endInteraction,
  extendDrawStroke,
  startDrawStroke,
  updateLayerPatch,
} from '../../store/actions'
import { getDoc } from '../../store/docStore'
import { useUiStore } from '../../store/uiStore'
import { CompareGlyph } from '../ui/icons'
import { CompareBadge } from './CompareBadge'
import { CropOverlay, CropReadout } from './CropOverlay'
import { LayerTransformOverlay } from './transformHandles'
import styles from './canvas.module.css'

const MIN_ZOOM = 0.2
const MAX_ZOOM = 8

/**
 * The X/Y sliders in the inspector run -20%..120%, so the drag has to reach
 * the same range or a layer parked off-canvas can never be dragged back.
 */
const DRAG_MIN = -0.2
const DRAG_MAX = 1.2

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function EditorCanvas({ source }: { source: ImageBitmap | null }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { canvas } = useRenderLoop(containerRef, source)
  const activeTool = useUiStore((state) => state.activeTool)
  const sheetDetent = useUiStore((state) => state.sheetDetent)
  const isInspector = useIsInspector()
  const compareHeld = useUiStore((state) => state.compareHeld)
  const blinkOn = useUiStore((state) => state.blinkOn)
  const splitOn = useUiStore((state) => state.splitOn)
  const splitPct = useUiStore((state) => state.splitPct)
  const setViewport = useUiStore((state) => state.setViewport)
  const viewport = useUiStore((state) => state.viewport)
  // IMP-016: the double-click-to-fit gesture exists but nothing said so.
  // Once the user has zoomed deliberately, a visible chip names the way
  // back; using it once suppresses the chip for the rest of the session.
  const [fitUsed, setFitUsed] = useState(false)
  const zoomed = viewport.scale !== 1 || viewport.x !== 0 || viewport.y !== 0
  const drawLayerId = useRef<string | null>(null)
  const movingLayerId = useRef<string | null>(null)
  const moveGrabOffset = useRef<{ dx: number; dy: number } | null>(null)
  // The perspective quad's toggle lives in the readout and the quad lives in the
  // overlay, and the two have to be *siblings* of the box the image is fitted into:
  // painted over it, the readout covers the bottom edge of the crop box and the `s`
  // handle with it. So the mode belongs here rather than inside either of them.
  // Closing the tool closes it, as unmounting the overlay did — adjusted here rather
  // than in an effect, which would be a second render for a value that is about to
  // be false anyway.
  const [perspectiveOn, setPerspectiveOn] = useState(false)
  const [perspectiveTool, setPerspectiveTool] = useState(activeTool)
  if (perspectiveTool !== activeTool) {
    setPerspectiveTool(activeTool)
    if (perspectiveOn) setPerspectiveOn(false)
  }

  const pointFromEvent = useCallback(
    (clientX: number, clientY: number) => {
      const rect = cachedRect(canvas)
      if (!rect || rect.width === 0 || rect.height === 0) return null
      return {
        x: clamp((clientX - rect.left) / rect.width, 0, 1),
        y: clamp((clientY - rect.top) / rect.height, 0, 1),
      }
    },
    [canvas],
  )

  const bind = useGesture(
    {
      onDragStart: ({ event }) => {
        if (activeTool !== 'draw') {
          const doc = getDoc()
          const selectedId = useUiStore.getState().selectedLayerId
          const layer = doc.layers.find((candidate) => candidate.id === selectedId)
          // Only kinds whose x/y the compositor actually reads are draggable;
          // `frame`, `redact` and `draw` draw from their own geometry.
          if (layer && isDraggableLayer(layer.kind)) {
            const point = pointFromEvent(
              (event as PointerEvent).clientX,
              (event as PointerEvent).clientY,
            )
            if (point) {
              movingLayerId.current = layer.id
              moveGrabOffset.current = {
                dx: point.x - layer.transform.x,
                dy: point.y - layer.transform.y,
              }
              beginInteraction('move-layer')
            }
          }
          return
        }
        const doc = getDoc()
        const selectedId = useUiStore.getState().selectedLayerId
        let layer =
          (doc.layers.find(
            (candidate) => candidate.id === selectedId && candidate.kind === 'draw',
          ) as DrawLayer | undefined) ??
          (doc.layers.find((candidate) => candidate.kind === 'draw') as DrawLayer | undefined)
        if (!layer) {
          // The interaction is opened *before* the layer lands, so the empty
          // drawing layer and the first stroke are one undo step: a first
          // stroke used to cost two (D2-F05).
          layer = createDrawLayer()
          beginInteraction('draw')
          addLayerToDoc(layer)
        } else {
          beginInteraction('draw')
        }
        drawLayerId.current = layer.id
        const point = pointFromEvent(
          (event as PointerEvent).clientX,
          (event as PointerEvent).clientY,
        )
        startDrawStroke(layer.id, point)
      },
      onDrag: ({ event, offset: [x, y] }) => {
        if (activeTool === 'draw') {
          const id = drawLayerId.current
          const point = pointFromEvent(
            (event as PointerEvent).clientX,
            (event as PointerEvent).clientY,
          )
          if (!id || !point) return
          extendDrawStroke(id, point)
          return
        }
        if (movingLayerId.current && moveGrabOffset.current) {
          const point = pointFromEvent(
            (event as PointerEvent).clientX,
            (event as PointerEvent).clientY,
          )
          if (!point) return
          const { dx, dy } = moveGrabOffset.current
          const id = movingLayerId.current
          const current = getDoc().layers.find(
            (candidate): candidate is Layer => candidate.id === id,
          )
          const transform = current?.transform ?? defaultTransform()
          updateLayerPatch(id, {
            transform: {
              ...transform,
              x: clamp(point.x - dx, DRAG_MIN, DRAG_MAX),
              y: clamp(point.y - dy, DRAG_MIN, DRAG_MAX),
            },
          })
          return
        }
        setViewport({ x, y })
      },
      onDragEnd: () => {
        if (activeTool === 'draw') {
          endInteraction()
          drawLayerId.current = null
        }
        if (movingLayerId.current) {
          endInteraction()
          movingLayerId.current = null
          moveGrabOffset.current = null
        }
      },
      onPinch: ({ offset: [scale] }) => {
        setViewport({ scale: clamp(scale, MIN_ZOOM, MAX_ZOOM) })
      },
      onWheel: ({ event, delta: [dx, dy] }) => {
        event.preventDefault()
        const current = useUiStore.getState().viewport
        if (event.ctrlKey || event.metaKey) {
          setViewport({ scale: clamp(current.scale * Math.exp(-dy * 0.01), MIN_ZOOM, MAX_ZOOM) })
        } else {
          setViewport({ x: current.x - dx, y: current.y - dy })
        }
      },
    },
    {
      drag: {
        from: () => [useUiStore.getState().viewport.x, useUiStore.getState().viewport.y],
        filterTaps: true,
      },
      pinch: {
        from: () => [useUiStore.getState().viewport.scale, 0],
        scaleBounds: { min: MIN_ZOOM, max: MAX_ZOOM },
      },
      wheel: { eventOptions: { passive: false } },
    },
  )

  useEffect(
    () => () => {
      useUiStore.getState().setCompareHeld(false)
      useUiStore.getState().setBlinkOn(false)
      useUiStore.getState().setSplitOn(false)
    },
    [],
  )

  const gesture = bind()

  /**
   * The canvas is laid out in the strip the sheet leaves, not in the box the
   * sheet then covers.
   *
   * `.canvasRegion` is the box between the two bars and the sheet is
   * `position: absolute; bottom: 0` inside it, so with a panel open the sheet
   * sat on top of the lower part of the canvas. The canvas was still fitted to
   * the *whole* region, which put the bottom of the photo — and with it five of
   * the eight crop handles, all four layer scale grips and the rotate grip —
   * under the sheet. On a phone those controls were drawn but could not be
   * touched, and a thumb aimed at one landed on a panel control instead.
   *
   * A margin rather than an inset because `.canvas` is the flex item every one
   * of those consumers already measures: `useRenderLoop` fits the output into
   * `.canvasStage`, and both `CropOverlay` and `LayerTransformOverlay` observe
   * their own overlay root, which fills that same stage. One number on one
   * element, and the pixels, the crop box and the grips all move together.
   * Shrinking it in the stylesheet instead would need the same number in three
   * places and would drift from `SHEET_HEIGHTS` the first time a detent changed.
   *
   * `peek` is the detent that makes the canvas roomiest, which is the point of
   * it: a long panel at `large` leaves a sliver, and dragging the sheet down is
   * how a reader asks for the image back.
   */
  const sheetInset =
    activeTool !== null && !isInspector ? { marginBottom: SHEET_HEIGHTS[sheetDetent] } : undefined

  return (
    <div className={styles.canvas} style={sheetInset}>
      {/* `.canvasStage` is the box `useRenderLoop` appends the canvas to and the
          overlays fill, so the image and the crop box are fitted from one
          measurement. `containerRef` is here rather than on `.canvas` because the
          crop readout below takes a row of `.canvas` for itself. */}
      {/* The stage carries the accessible name (IMP-065): the painted
          <canvas> inside it is swapped by both backends, so the label lives
          on the stable wrapper, and the description states the pointer
          limitation where a reader lands on the surface. */}
      <div
        className={styles.canvasStage}
        ref={containerRef}
        role="img"
        aria-label="Photo canvas"
        aria-describedby="canvas-pointer-hint"
      >
        <p id="canvas-pointer-hint" className={styles.srOnly}>
          Placing a stroke requires a pointer or touch. Double-click the canvas to fit the whole
          photo.
        </p>
        <div
          className={styles.gestureLayer}
          {...gesture}
          onDoubleClick={() => {
            setFitUsed(true)
            useUiStore.getState().resetViewport()
          }}
        />
        {zoomed && !fitUsed && (
          <p className={styles.fitHint}>Double-click the canvas to fit the whole photo</p>
        )}
        {activeTool === 'crop' && <CropOverlay perspectiveOn={perspectiveOn} />}
        {activeTool !== 'crop' && <LayerTransformOverlay />}
        {splitOn && (
          <div
            className={styles.splitDivider}
            style={{ left: `${splitPct}%` }}
            role="separator"
            tabIndex={0}
            aria-label="Compare divider"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={splitPct}
            aria-valuetext={`${splitPct}%`}
            onKeyDown={(event) => {
              const setPct = useUiStore.getState().setSplitPct
              if (event.key === 'ArrowLeft') {
                event.preventDefault()
                setPct(splitPct - 1)
              } else if (event.key === 'ArrowRight') {
                event.preventDefault()
                setPct(splitPct + 1)
              } else if (event.key === 'Home') {
                event.preventDefault()
                setPct(0)
              } else if (event.key === 'End') {
                event.preventDefault()
                setPct(100)
              }
            }}
            onPointerDown={(event) => {
              event.preventDefault()
              const move = (moveEvent: PointerEvent) => {
                const rect = cachedRect(containerRef.current)
                if (!rect || rect.width === 0) return
                useUiStore
                  .getState()
                  .setSplitPct(((moveEvent.clientX - rect.left) / rect.width) * 100)
              }
              const up = () => {
                window.removeEventListener('pointermove', move)
                window.removeEventListener('pointerup', up)
              }
              window.addEventListener('pointermove', move)
              window.addEventListener('pointerup', up)
            }}
          />
        )}
      </div>
      <div className={styles.compareRow}>
        <button
          type="button"
          className={styles.compareToggle}
          aria-pressed={compareHeld}
          onClick={() => useUiStore.getState().setCompareHeld(!compareHeld)}
        >
          <CompareGlyph />
          <span className={styles.toggleLabel}>Compare</span>
        </button>
        <button
          type="button"
          className={styles.compareToggle}
          aria-pressed={blinkOn}
          aria-label="Blink compare, alternating every 500 ms"
          onClick={() => useUiStore.getState().setBlinkOn(!blinkOn)}
        >
          <CompareGlyph />
          <span className={styles.toggleLabel}>Blink</span>
        </button>
        <button
          type="button"
          className={styles.compareToggle}
          aria-pressed={splitOn}
          aria-label="Split compare"
          onClick={() => useUiStore.getState().setSplitOn(!splitOn)}
        >
          <CompareGlyph />
          <span className={styles.toggleLabel}>Split</span>
        </button>
      </div>
      {compareHeld && <CompareBadge />}
      {activeTool === 'crop' && (
        <CropReadout perspectiveOn={perspectiveOn} onPerspective={setPerspectiveOn} />
      )}
    </div>
  )
}
