$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$stagingRoot = $null
$jdkRoot = if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
  $env:JAVA_HOME
} else {
  Join-Path $env:LOCALAPPDATA 'Programs\Microsoft\jdk-21.0.13.1-1'
}
$sdkRoot = if ($env:ANDROID_HOME -and (Test-Path $env:ANDROID_HOME)) {
  $env:ANDROID_HOME
} elseif ($env:ANDROID_SDK_ROOT -and (Test-Path $env:ANDROID_SDK_ROOT)) {
  $env:ANDROID_SDK_ROOT
} else {
  Join-Path $env:LOCALAPPDATA 'Android\Sdk'
}

if (-not (Test-Path (Join-Path $jdkRoot 'bin\java.exe'))) {
  throw "JDK 21 not found at '$jdkRoot'. Set JAVA_HOME or install JDK 21."
}
if (-not (Test-Path (Join-Path $sdkRoot 'platforms\android-37.0'))) {
  throw "Android SDK API 37 not found at '$sdkRoot'. Set ANDROID_HOME or install platform 37."
}

$env:JAVA_HOME = $jdkRoot
$env:ANDROID_HOME = $sdkRoot
$env:ANDROID_SDK_ROOT = $sdkRoot
$env:PATH = "$jdkRoot\bin;$sdkRoot\platform-tools;$env:PATH"
$sdkPathForGradle = $sdkRoot.Replace('\', '\\')

Push-Location $projectRoot
try {
  Set-Content -LiteralPath (Join-Path $projectRoot 'android\local.properties') -Value "sdk.dir=$sdkPathForGradle" -Encoding Ascii
  & npm.cmd run android:sync
  if ($LASTEXITCODE -ne 0) {
    throw "npm run android:sync failed with exit code $LASTEXITCODE."
  }

  $stagingRoot = Join-Path $env:TEMP ("finance-app-android-build-" + [Guid]::NewGuid().ToString('N'))
  $stagedAndroid = Join-Path $stagingRoot 'android'
  New-Item -ItemType Directory -Force -Path $stagedAndroid | Out-Null
  & robocopy (Join-Path $projectRoot 'android') $stagedAndroid /E /XD build .gradle /NFL /NDL /NJH /NJS /NP
  if ($LASTEXITCODE -ge 8) {
    throw "Could not stage Android sources; robocopy returned exit code $LASTEXITCODE."
  }

  $stagedCapacitorParent = Join-Path $stagingRoot 'node_modules\@capacitor'
  Get-ChildItem -LiteralPath (Join-Path $projectRoot 'node_modules\@capacitor') -Directory |
    Where-Object { (Test-Path (Join-Path $_.FullName 'android')) -or (Test-Path (Join-Path $_.FullName 'capacitor')) } |
    ForEach-Object {
      $stagedPluginDir = Join-Path $stagedCapacitorParent $_.Name
      New-Item -ItemType Directory -Force -Path $stagedPluginDir | Out-Null
      & robocopy $_.FullName $stagedPluginDir /E /XD build .gradle /NFL /NDL /NJH /NJS /NP
      if ($LASTEXITCODE -ge 8) {
        throw "Could not stage Capacitor $($_.Name) sources; robocopy returned exit code $LASTEXITCODE."
      }
    }
  Set-Content -LiteralPath (Join-Path $stagedAndroid 'local.properties') -Value "sdk.dir=$sdkPathForGradle" -Encoding Ascii

  Push-Location $stagedAndroid
  try {
    $wrapperProperties = Get-Content -LiteralPath (Join-Path $stagedAndroid 'gradle\wrapper\gradle-wrapper.properties') -Raw
    $gradleVersionMatch = [regex]::Match($wrapperProperties, 'gradle-([^/-]+)-(all|bin)\.zip')
    $gradleExecutable = $null
    if ($gradleVersionMatch.Success) {
      $gradleDistribution = 'gradle-' + $gradleVersionMatch.Groups[1].Value + '-' + $gradleVersionMatch.Groups[2].Value
      $gradleCacheRoot = Join-Path $env:USERPROFILE ('.gradle\wrapper\dists\' + $gradleDistribution)
      $cachedGradle = Get-ChildItem -LiteralPath $gradleCacheRoot -Filter 'gradle.bat' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
      if ($cachedGradle) {
        $gradleExecutable = $cachedGradle.FullName
      }
    }

    if ($gradleExecutable) {
      & $gradleExecutable assembleDebug
    } else {
      & .\gradlew.bat assembleDebug
    }
    if ($LASTEXITCODE -ne 0) {
      throw "Gradle failed with exit code $LASTEXITCODE."
    }
  } finally {
    Pop-Location
  }

  $apkSource = Join-Path $stagedAndroid 'app\build\outputs\apk\debug\app-debug.apk'
  $apkDestination = Join-Path $projectRoot 'dist\Simpl-debug.apk'
  Copy-Item -LiteralPath $apkSource -Destination $apkDestination -Force
  Write-Output "APK generated: $apkDestination"
} finally {
  Pop-Location
  if ($stagingRoot) {
    $resolvedTempRoot = [System.IO.Path]::GetFullPath($env:TEMP).TrimEnd('\') + '\'
    $resolvedStagingRoot = [System.IO.Path]::GetFullPath($stagingRoot)
    if ($resolvedStagingRoot.StartsWith($resolvedTempRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
      Remove-Item -LiteralPath $resolvedStagingRoot -Recurse -Force -ErrorAction SilentlyContinue
    }
  }
}
