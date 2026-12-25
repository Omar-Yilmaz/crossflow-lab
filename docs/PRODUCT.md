# CrossFlow Lab — Product Specification

**Full Name:** CrossFlow Lab — Commingled Multi-Layer Well & PLT Diagnostics Studio  
**Academic Credit:** Assist. Prof. Dr. Mohammed Jawad Zeinalabideen — Production Engineering (4th Year), Petroleum Engineering Department, College of Engineering, University of Kirkuk.

## Target Users & Operating Mode
- **Mode:** Operate (live engineering laboratory & lecture demonstration instrument).
- **Primary Contexts:**
  1. University lecture hall DataShow projector (1280×720 / 1440×900, bright ambient room light, high legibility from back row).
  2. Student laptop/tablet self-study and multi-rate well-test homework verification (offline, bilingual EN / AR full logical RTL).

## Core Functional Requirements
1. **Deterministic Physics Engine (`src/physics/commingled.ts`)**
   - 2-layer or 3-layer commingled linear PI model: $q_i(P_{wf}) = J_i (p_{si} - P_{wf})$ (signed: positive production into wellbore, negative crossflow/injection into thief zone).
   - Dual Composite IPR curves:
     - **True Crossflow Linear Composite:** $Q_{\text{total}}(P_{wf}) = \sum J_i(p_{si} - P_{wf})$ crossing $Q_{\text{total}} = 0$ at exact shut-in equilibrium $p_{eq} = \frac{\sum J_i p_{si}}{\sum J_i}$.
     - **No-Crossflow Piecewise Kinked Composite:** $Q_{\text{noCF}}(P_{wf}) = \sum \max(0, J_i(p_{si} - P_{wf}))$ with exact slope kinks at each layer static pressure $p_{si}$, shading the exact crossflow loss gap between the two curves.
   - Exact internal shut-in crossflow rate $q_{\text{crossflow}}$ (sum of positive layer rates at $P_{wf} = p_{eq}$).
   - Water Cut (%) vs. $P_{wf}$: $WC(P_{wf}) = \frac{\max(0, q_w)}{\max(0, q_o) + \max(0, q_w)} \times 100$.
   - Multi-Rate Well Test Least-Squares Regression Solver supporting 2–6 rows in either `(P_wf, q_o, q_w)` or `(P_wf, Q_total, WC%)` input mode, with automatic detection/flagging of zero-clamped surface water points during crossflow (`q_w = 0`), plus $R^2$ goodness-of-fit and KaTeX step-by-step derivation.
   - Virtual PLT Profile Model: depth-resolved cumulative flow $Q(z)$, fluid velocity, signed spinner RPS, and fluid-density / water-holdup track from bottom perforation to wellhead.
2. **Signature Visuals (Pure SVG + HTML5 Canvas, 60fps CPU-safe)**
   - Left Stage: Engineering wellbore cutaway (surface wellhead gauges, status indicator, casing, cement sheath, 2-or-3 dynamic Oil/Water layers, perforated intervals, 60fps Canvas fluid particles reversing direction during crossflow) + draggable/auto-scan PLT impeller tool + compact 2-track synchronized PLT log (Spinner RPS + $Q(z)$ & Density/Holdup).
   - Right Stage: Synchronized Analytical Instrument Deck:
     - Tab 1 (Diagnostics): Commingled IPR Chart (individual layer lines, True Crossflow Composite, No-Crossflow Kinked Composite, shaded crossflow zone, pinned $P_{eq}$, live operating point) + Water Cut & Drawdown Optimizer dual-axis chart.
     - Tab 2 (Regression Lab): Multi-rate well-test table + input mode toggle + live least-squares scatter/fit plot + KaTeX derivation + "Apply Solved Parameters to Simulator" action.
   - Tactile $P_{wf}$ Vernier Slider with magnetic snap detents at $p_{si}$ and $p_{eq}$.
3. **Classroom & Reporting**
   - One-click **DataShow Projector Mode** (high-contrast enlarged typography, collapsed secondary drawers, active physics callout strip).
   - Bilingual EN / AR with strict logical RTL (`dir="rtl"`), zero Arabic letter-spacing, `<bdi dir="ltr">` numeric isolation, and LTR-locked scientific SVGs.
   - Presets clearly labeled `Sample Field Case` (`Kirkuk Dual-Zone Oil/Water (Sample)`, `High-Differential Crossflow Case (Sample)`, `3-Layer Commingled Field Case (Sample)`) plus editable `Custom / CW7 Input`.
   - Print-to-PDF A4 Engineering Report + UTF-8 BOM CSV export.
   - Zero external runtime network calls (self-hosted fonts & KaTeX + single-file offline HTML output).
