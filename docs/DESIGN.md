# CrossFlow Lab — Design System (`DESIGN.md`)

## Visual World
**Swiss Petro-Physics Instrument & Architectural Technical Blueprint** — tactile precision inspired by Braun industrial instruments, Teenage Engineering hardware encoders, and Schlumberger open-hole/cased-hole wireline logs. Zero dark-neon, zero generic SaaS cards, zero decorative gradients or glows.

## Color Tokens (`oklch()`, 3-Layer Architecture)
- **Canvas / Lab Paper (`--surface-canvas`):** `oklch(97.5% 0.008 85)` — Warm Alabaster with ultra-subtle `1px` engineering graph hairline grid (`oklch(91% 0.01 85)` at 24px minor / 120px major).
- **Instrument Deck (`--surface-panel`):** `oklch(99% 0.004 85)` — Crisp matte drafting vellum, separated by `1px solid var(--border-frame)` (no nested cards, no heavy drop shadows).
- **Recessed Well/Track (`--surface-recess`):** `oklch(95.2% 0.01 85)` — Slightly cooler paper recess for gauges, tracks, and table headers.
- **Primary Ink & Frames (`--ink-primary`):** `oklch(20% 0.015 250)` — Deep Slate Charcoal (`>= 12:1` contrast on alabaster).
- **Secondary Ink (`--ink-muted`):** `oklch(44% 0.018 250)` — Technical graphite (`>= 5.8:1` contrast).
- **Hairline Borders (`--border-subtle` / `--border-frame`):** `oklch(87% 0.01 85)` / `oklch(76% 0.014 250)`.
- **Oil Phase Accent (`--phase-oil`):** `oklch(62% 0.16 65)` (text/stroke) & `oklch(68% 0.16 65)` (fill/particles) — Precision Petroleum Amber.
- **Water / Thief-Zone Phase Accent (`--phase-water`):** `oklch(52% 0.16 245)` (text/stroke) & `oklch(55% 0.16 245)` (fill/particles) — Cobalt Cerulean.
- **Crossflow / Reverse-Flow Alert (`--signal-crimson`):** `oklch(54% 0.21 25)` (text/stroke) & `oklch(58% 0.21 25)` (fill/band) — Signal Crimson.
- **DataShow Mode Boost:** Increases base font scale (`1.12x`), bumps hairline borders to `1.5px`, raises contrast of inks to `oklch(14% 0.015 250)` on pure white paper `oklch(99.5% 0.003 85)`, collapses secondary controls, and emphasizes active physics readouts.

## Typography
- **English Display & UI:** `Space Grotesk` (self-hosted `@fontsource/space-grotesk`, weights 500, 600, 700).
- **Arabic RTL UI & Headers:** `IBM Plex Sans Arabic` (self-hosted `@fontsource/ibm-plex-sans-arabic`, weights 400, 500, 600, 700). Strict `letter-spacing: 0` and `line-height: 1.75` for Arabic text.
- **Telemetry, Gauges, Equations & Depths:** `JetBrains Mono` (self-hosted `@fontsource/jetbrains-mono`, weights 400, 500, 600) with mandatory `font-variant-numeric: tabular-nums`.

## Craft Rules & Anti-Slop Constraints
- Concentric border radii: outer panel `8px`, inner controls `5px` (`8 = 5 + 3`), pill badges `4px` (machined instrument tags).
- No eyebrow/kicker labels above headings; no cards nested inside cards; no one-sided colored accent stripes; no gradient text; no emoji UI icons; no hard offset shadows.
- Logical CSS properties exclusively (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `text-end`, `border-s`, `border-e`); scientific `<svg>` locked to `style={{ direction: 'ltr' }}`; signed numbers wrapped in `<bdi dir="ltr">`.
- Tactile micro-interactions: `150ms cubic-bezier(0.22, 1, 0.36, 1)` transitions, `scale(0.98)` active press on buttons, magnetic snap detents on the $P_{wf}$ vernier rail, and `prefers-reduced-motion` support.
