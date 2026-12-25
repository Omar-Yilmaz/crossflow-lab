# CrossFlow Lab — Implementation Plan

1. **Workspace & Toolchain:** Vite + React 19 + TypeScript + Tailwind CSS v4 + Vitest + `vite-plugin-singlefile` + self-hosted `@fontsource` fonts + local `katex`.
2. **Physics Core (`src/physics/commingled.ts` + `src/physics/commingled.test.ts`):**
   - Multi-layer (2 or 3 layers) signed linear PI calculations, $Q_{\text{total}}$, exact $p_{eq}$, exact shut-in $q_{\text{crossflow}}$, True Crossflow vs. No-Crossflow piecewise IPR sampling with exact kink coordinates at each $p_{si}$, Water Cut $WC(P_{wf})$, optimal drawdown analyzer.
   - Multi-rate well test least-squares solver (`(P_wf, q_o, q_w)` and `(P_wf, Q_total, WC%)` modes), automatic zero-clamped surface water-row flagging, $R^2$ computation, and regression diagnostics.
   - Virtual PLT depth profile (`Q(z)`, velocity `ft/min`, signed spinner `RPS`, mixture density `g/cc`, water holdup `Y_w`) from bottom perforation to wellhead.
3. **Bilingual i18n & Presets (`src/i18n/translations.ts`, `src/data/presets.ts`):**
   - Full EN / AR dictionary with petroleum-engineering terminology (e.g., التدفق المتقاطع, ضغط التوازن عند الغلق, دليل الإنتاجية, مجس الإنتاجية الدوار).
   - 3 clearly labeled `Sample Field Case` presets + editable `Custom / CW7 Input`.
4. **Left Stage (`WellborePltStage.tsx`):**
   - High-precision SVG wellbore cutaway + synchronized 60fps HTML5 Canvas oil/water particle flow engine reversing direction cleanly during crossflow.
   - Interactive draggable & auto-scanning PLT spinner tool + compact 2-track wireline log (Track 1: Spinner RPS & Cumulative $Q(z)$; Track 2: Mixture Density & Water Holdup) locked to `direction: ltr`.
5. **Tactile Vernier Control (`VernierPwfSlider.tsx`):**
   - Precision machined vernier scale with magnetic snap detents at every $p_{si}$ and $p_{eq}$, fine nudge buttons, keyboard arrow support, and direct numeric input.
6. **Right Stage (`InstrumentDeck.tsx`):**
   - Tab 1: Dual synchronized SVG charts — **Commingled IPR** (individual layer lines, True Crossflow composite, No-Crossflow kinked composite, crossflow loss gap shading, pinned $p_{eq}$, draggable/live operating point) + **Water Cut & Drawdown Optimizer** (dual-axis $q_o$ and $WC\%$).
   - Tab 2: **Multi-Rate Regression Lab** — editable 2–6 row test table, input mode toggle, zero-clamp crossflow row warnings, least-squares fit SVG scatter/line chart, KaTeX step-by-step mathematical derivations, and one-click Apply to Simulator.
   - Collapsible **Layer Parameters Drawer** (2 or 3 layers, add/remove layer, edit $p_{si}, J_i$, fluid type, depth interval).
7. **DataShow Mode, A4 Print-to-PDF Report & UTF-8 BOM CSV Export.**
8. **Verification Gate:** Vitest unit suite, TypeScript strict check, `npx.cmd impeccable detect src/`, RTL physical-direction `rg` audit, offline single-file production build, and bounded `/browser` visual verification (Desktop 1440×900, DataShow Mode, Arabic RTL).
