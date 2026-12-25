# CrossFlow Lab — Project Root

- **For Professor Handoff (Ready to copy to USB or share):**
  Open **`For_Dr_Mohammed_Jawad/`** (or send **`CrossFlowLab_For_Dr_Mohammed_Jawad.zip`**) — contains only the 4 clean end-user files (`.exe`, `.apk`, offline `.html`, and Quick Start Guide).
- **Developer Commands:**
  - `npm run dev` — Local development server
  - `npm test` — Run deterministic physics & story unit tests (Vitest)
  - `npm run build` — Build standalone offline `dist/index.html`
  - `npm run build:exe` — Build Windows desktop `release/windows/CrossFlowLab.exe`
  - `powershell -File scripts/build-apk.ps1` — Build Android `release/android/CrossFlowLab.apk`
  - `powershell -File scripts/package-delivery.ps1` — Refresh `For_Dr_Mohammed_Jawad/` and the delivery ZIP
