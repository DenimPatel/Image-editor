/**
 * Modules under `src/` that have no sibling `*.test.ts(x)` file — recorded,
 * with the reason each is acceptable for now, so the list can only shrink
 * through deliberate edits here.
 *
 * `testRegistry.test.ts` walks the tree and fails when a module without a
 * sibling test is missing from this list, or when an entry here has gained
 * a sibling test (delete the entry then). Adding a new untested module is
 * therefore a conscious, reviewed act: either give it a test, or write its
 * reason down in this file.
 *
 * Generated 2026-12-09 by walking `src/**` for `*.{ts,tsx}` modules
 * (excluding `*.test.*`, `*.d.ts`, `main.tsx`, `vite-env.d.ts`) with no
 * sibling test. IMP-099/IMP-100 delete the `src/gl` entries as direct
 * tests land.
 */
export type UntestedModule = { module: string; reason: string }

export const UNTESTED_MODULES: UntestedModule[] = [
  {
    module: 'src/components/canvas/CompareBadge.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/canvas/PassportGuides.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/canvas/SafeAreaOverlay.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/controls/ColorField.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/controls/IconButton.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/controls/ParameterRing.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/controls/Stepper.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/controls/StraightenDial.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/controls/Toast.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/controls/sheetHeights.ts',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/editor/PresetPopover.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/Button.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/Chip.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/ConfirmDialog.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/CrashOnPurpose.tsx',
    reason: 'A component whose job is to throw inside tests of the error boundary.',
  },
  {
    module: 'src/components/ui/DiagnosticsReport.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/EmptyState.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/IconTile.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/Nav.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/RouteError.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/RouteTitle.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/ThemeToggle.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/focusTrap.ts',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/icons/adjustments.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/aspect.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/base.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/blends.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/brushes.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/chrome.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/cropActions.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/exportActions.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/frames.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/index.ts',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/redactModes.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/shapes.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/signature.ts',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/stickers.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/icons/toolTabs.tsx',
    reason:
      'Pure glyph component; its drawing and accessible-name contract are asserted by the panels that render it.',
  },
  {
    module: 'src/components/ui/lookThumbUrl.ts',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/useMediaQuery.ts',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/components/ui/useMenuPopover.tsx',
    reason:
      'Presentational component with no sibling test; rendered and asserted through the consuming panel/page suites.',
  },
  {
    module: 'src/features/export/fakeCanvas.ts',
    reason: 'Test double for export canvases; the suites that install it are its coverage.',
  },
  {
    module: 'src/features/layers/factory.ts',
    reason:
      'Layer factories/model helpers; asserted through panels/factory-consuming suites and factory tests under features.',
  },
  {
    module: 'src/features/layers/layerOps.ts',
    reason: 'Layer operations; asserted through the layer panels/store suites.',
  },
  {
    module: 'src/gl/context.ts',
    reason:
      'WebGL2 context creation and loss handling; driven through the renderer suites against the fake GL \u2014 direct unit tests are IMP-099.',
  },
  {
    module: 'src/gl/fakegl.ts',
    reason: 'Test double for the WebGL2 context; the suites that install it are its coverage.',
  },
  {
    module: 'src/gl/framebuffer.ts',
    reason:
      'Framebuffer pools; exercised by the renderer suites against the fake GL \u2014 direct unit tests are IMP-100.',
  },
  {
    module: 'src/gl/limits.ts',
    reason:
      'Render-limit probing/planning; exercised by the renderer suites \u2014 direct unit tests are IMP-099.',
  },
  {
    module: 'src/gl/luts.ts',
    reason:
      'LUT strip loading/caching; exercised by the prepare/LUT renderer tests \u2014 direct unit tests are IMP-100.',
  },
  {
    module: 'src/gl/pass-colors.ts',
    reason:
      'Pass tint constants; consumed by the pass pipeline suites \u2014 direct unit tests are IMP-100.',
  },
  {
    module: 'src/gl/pixel-scale.ts',
    reason:
      'Half-float pixel-scale choice; consumed by the pipeline suites \u2014 direct unit tests are IMP-100.',
  },
  {
    module: 'src/gl/program.ts',
    reason:
      'Shader program cache; exercised by the renderer suites against the fake GL \u2014 direct unit tests are IMP-099.',
  },
  {
    module: 'src/gl/quad.ts',
    reason:
      'Fullscreen-quad VAO setup; exercised by every fake-GL renderer suite \u2014 direct unit tests are IMP-100.',
  },
  {
    module: 'src/gl/renderer.ts',
    reason: 'Covered by renderer.passes/pipeline/matrix suites; no exact-name sibling test file.',
  },
  {
    module: 'src/gl/shaders/index.ts',
    reason: 'Shader source barrel; each shader is compiled by e2e/shader-compile.spec.ts.',
  },
  {
    module: 'src/gl/texture.ts',
    reason:
      'GPU texture upload/disposal; exercised by the renderer suites against the fake GL \u2014 direct unit tests are IMP-100.',
  },
  {
    module: 'src/hooks/useHaptics.ts',
    reason: 'Haptic feedback hook; exercised through the components that call it, no sibling test.',
  },
  {
    module: 'src/hooks/useTheme.ts',
    reason: 'Theme hook; exercised through the appearance suites/components that consume it.',
  },
  {
    module: 'src/lib/licenses.ts',
    reason: 'Licence table asserted by src/components/ui/licenses.test.ts, not a sibling file.',
  },
  {
    module: 'src/lib/metadata/jpeg.ts',
    reason: 'JPEG chunk surgery; covered through dpi/export suites \u2014 no sibling test.',
  },
  {
    module: 'src/lib/metadata/policy.ts',
    reason:
      'Metadata stripping policy; covered through the metadata suites \u2014 no sibling test.',
  },
  {
    module: 'src/lib/persist/fakeIndexedDb.ts',
    reason: 'Test double for IndexedDB; the persistence suites that install it are its coverage.',
  },
  {
    module: 'src/model/assetsSingleton.ts',
    reason: 'Module-singleton AssetStore wiring; exercised by every suite that loads a doc.',
  },
  {
    module: 'src/model/ids.ts',
    reason: 'Id minting helpers; asserted indirectly through store/history suites.',
  },
  {
    module: 'src/model/types.ts',
    reason: 'Document model types only; no runtime behaviour to test.',
  },
  {
    module: 'src/render/backend.ts',
    reason: 'RenderBackend interface and request types only; no runtime code.',
  },
  {
    module: 'src/render/cpu-passes.ts',
    reason: 'The CPU pass list itself; asserted through fallback2d.test.ts and the parity suites.',
  },
  {
    module: 'src/render/fake2d.ts',
    reason: 'Test double for the Canvas2D context; the suites that install it are its coverage.',
  },
  {
    module: 'src/render/gl-replay.ts',
    reason: 'Test helper replaying GL frames for the parity suites.',
  },
  {
    module: 'src/render/layers.ts',
    reason:
      'Layer compositing on the presentation canvas; exercised through the editor/layer panels suites.',
  },
]
