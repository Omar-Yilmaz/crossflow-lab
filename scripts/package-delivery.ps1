$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$deliveryDir = Join-Path $projectRoot 'For_Dr_Mohammed_Jawad'
$zipPath = Join-Path $projectRoot 'CrossFlowLab_For_Dr_Mohammed_Jawad.zip'

# Clean debug sidecar clutter in release/windows
Get-ChildItem (Join-Path $projectRoot 'release\windows\*') -Include '*.pdb','*.xml' -File -ErrorAction SilentlyContinue | Remove-Item -Force

# Recreate spotless delivery folder
if (Test-Path $deliveryDir) { Remove-Item $deliveryDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $deliveryDir | Out-Null

Copy-Item (Join-Path $projectRoot 'release\windows\CrossFlowLab.exe') (Join-Path $deliveryDir '1_CrossFlowLab_Windows.exe') -Force
Copy-Item (Join-Path $projectRoot 'release\android\CrossFlowLab.apk') (Join-Path $deliveryDir '2_CrossFlowLab_Android.apk') -Force
Copy-Item (Join-Path $projectRoot 'dist\index.html') (Join-Path $deliveryDir '3_CrossFlowLab_Offline_Browser.html') -Force

$readmeText = @"
====================================================================
  CrossFlow Lab — مختبر التدفق المتقاطع وتشخيص الآبار متعددة الطبقات
  جامعة كركوك — كلية الهندسة — قسم هندسة النفط (المرحلة الرابعة)
  مُهدى ومُصمَّم لـ: أ.م.د. محمد جواد زين العابدين (هندسة الإنتاج)
====================================================================

[دليل التشغيل السريع — بالعربية]
يعمل التطبيق بالكامل دون إنترنت (Offline). اختر الملف المناسب لجهازك:

  1) لحاسوب ويندوز / قاعة المحاضرات (DataShow):
     اضغط مرتين على:  1_CrossFlowLab_Windows.exe
     (يعمل مباشرة على أي حاسوب Windows 10/11 دون الحاجة لتثبيت .NET أو إنترنت!
      اضغط زر F11 لملء الشاشة على جهاز العرض، وزر DataShow Mode لتكبير الخطوط).

  2) لهواتف أندرويد (Android):
     انقل الملف:      2_CrossFlowLab_Android.apk
     إلى الهاتف واضغط عليه للتثبيت المباشر.

  3) لحواسيب Windows / Mac / Linux (متصفح مباشر دون تثبيت):
     اضغط مرتين على:  3_CrossFlowLab_Offline_Browser.html
     (ملاحظة لهواتف iPhone: نظام iOS يمنع تشغيل JavaScript للملفات المحلية؛ لتشغيله على الآيفون يُفتح عبر رابط ويب HTTPS).

أبرز المزايا داخل المختبر:
  • يحتوي على بيانات واجب المحاضرة الموثّقة (PE17 — Classwork No. 7) جاهزة افتراضياً،
    إضافةً إلى حالات حقلية نموذجية ومساحة إدخال مخصصة للتمارين.
  • زر "تشغيل الشرح التلقائي" يحرّك ضغط قاع البئر (P_wf) ومجس الإنتاجية (PLT) تلقائياً
    عبر 5 مراحل لشرح ظاهرة التدفق المتقاطع خطوة بخطوة.
  • يدعم اللغة العربية (RTL) والإنجليزية، والوضع الليلي والنهاري، وطباعة تقرير A4 PDF
    وتصدير البيانات إلى Excel (CSV).

--------------------------------------------------------------------

[Quick Start Guide — English]
100% Offline-Ready Scientific Studio. Choose the file for your device:

  1) Windows PC / Classroom DataShow Projector (Self-Contained — No .NET Required):
     Double-click:    1_CrossFlowLab_Windows.exe
     (Press F11 for fullscreen projector mode; click "DataShow Mode" for high contrast).

  2) Android Phone / Tablet (Android 8.0+):
     Copy and tap:    2_CrossFlowLab_Android.apk

  3) Desktop Browser (Windows / macOS / Linux — Zero Install):
     Double-click:    3_CrossFlowLab_Offline_Browser.html
     (Note for iPhone/iOS: Apple Quick Look blocks JavaScript in local .html files; use an HTTPS web link in Safari for iPhone).

Key Classroom Features:
  • Pre-loaded with verified PE17 Classwork No. 7 data, Sample Field Cases,
    and an editable Custom slot + Multi-Rate Linear Regression Lab with KaTeX derivations.
  • Click "Auto-Play Walkthrough" for a 5-stage animated demonstration of Normal Production,
    Crossflow onset, Shut-In Equilibrium (P_eq), Virtual PLT detection, and Regression solving.
  • Supports English / Arabic RTL, Day & Night Mode, Print-to-PDF A4 Report, and CSV Export.
"@

# Write UTF-8 with BOM so Windows Notepad renders Arabic cleanly on any PC
$utf8Bom = New-Object System.Text.UTF8Encoding($true)
[System.IO.File]::WriteAllText((Join-Path $deliveryDir '0_START_HERE_اقرأني.txt'), $readmeText, $utf8Bom)

# Build clean shareable ZIP
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Compress-Archive -Path "$deliveryDir\*" -DestinationPath $zipPath -CompressionLevel Optimal

Write-Host '=== DELIVERY FOLDER ==='
Get-ChildItem $deliveryDir | Sort-Object Name | Select-Object Name, @{N='SizeMB';E={[math]::Round($_.Length/1MB,2)}}
Write-Host '=== DELIVERY ZIP ==='
Get-Item $zipPath | Select-Object Name, @{N='SizeMB';E={[math]::Round($_.Length/1MB,2)}}
Write-Host '=== CLEAN RELEASE FOLDER ==='
Get-ChildItem (Join-Path $projectRoot 'release') -Recurse -File | Select-Object FullName, @{N='SizeMB';E={[math]::Round($_.Length/1MB,2)}}
