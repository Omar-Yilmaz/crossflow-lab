$ErrorActionPreference = 'Stop'

$toolchain = 'D:\Workspace\Tools\android-toolchain'
$env:JAVA_HOME = "$toolchain\jdk-21"
$env:ANDROID_HOME = "$toolchain\sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:GRADLE_USER_HOME = "$toolchain\gradle-home"
$env:PATH = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\cmdline-tools\latest\bin;$env:ANDROID_HOME\platform-tools;$env:PATH"

$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot

Write-Host '1/3 Building offline web bundle...'
npm.cmd run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host '2/3 Syncing Capacitor Android assets...'
npx.cmd cap sync android
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host '3/3 Compiling CrossFlowLab.apk...'
Set-Location "$projectRoot\android"
.\gradlew.bat assembleDebug --no-daemon
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

New-Item -ItemType Directory -Force -Path "$projectRoot\release\android" | Out-Null
Copy-Item 'app\build\outputs\apk\debug\app-debug.apk' "$projectRoot\release\android\CrossFlowLab.apk" -Force
Get-Item "$projectRoot\release\android\CrossFlowLab.apk" | Select-Object FullName, Length
