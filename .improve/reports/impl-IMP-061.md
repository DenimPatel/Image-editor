# IMP-061 — Collapse the Hub header at ≤640px and stop it occluding scrolled content

Outcome: DONE attempt 1.

Measured before: 170.8px at 390px (three wrapped rows), 80.2px at 1280px.

- `Nav` DOM regrouped: brand + primary cluster (theme toggle, CTA) +
  Appearance as its own sibling. At ≤640px the inner row wraps after the
  primary cluster: row one is brand + theme + CTA (51px), row two is
  Appearance alone, right-aligned — measured **119.2px** total.
  Desktop keeps one row at 80.2px (control order Theme → CTA →
  Appearance; heights and row shape unchanged, recorded here because
  the baseline order had Appearance first).
- `html` carries `scroll-padding-top: var(--ie-header-height)` from the
  single token in `tokens.css` (80px desktop / 119px phone — both
  measured), so anchor and focus scrolling land content clear of the
  sticky header; pinned by declaration test + computed-style e2e.
- Scroll shadow: the header gains its hairline + shadow only once
  `scrollY > 0` (`navScrolled` class from a passive scroll listener);
  at rest the border is transparent and no shadow is painted.
- `--ie-panel-chrome` at ≤640px rebased 212px → 143px for the compact
  header (119 + 24 clearance, same headroom rule as before).

Verification:
- E2e (`journey.responsive.spec.ts`, chromium): 390px header ≤120px,
  CTA above Appearance (row one shared), scroll-padding within 2px of
  measured header height, `scrollIntoView` lands the first card clear
  below the header bottom, shadow absent at top and present after a
  600px wheel; 1280px one-row unchanged. Full-page screenshot attached.
  (390px in a desktop browser is not the Pixel 7 profile — noted per
  the verification method.)
- Mutation (mobile padding inflated): the 390px case fails on height.
- Declaration pins in `responsiveLayout.test.ts`; typecheck + lint clean.
