<#
PowerShell setup helper:
- Ensures Gradle wrapper exists for the backend by running `gradle wrapper`.
- If `gradle` is not installed, downloads a Gradle distribution temporarily and uses it to run the wrapper.

Usage: run from repository root:
  .\scripts\setup-local.ps1
#>

$backendDir = Join-Path $PSScriptRoot "..\backend"
$gradleWrapper = Join-Path $backendDir "gradlew"

if (Test-Path $gradleWrapper) {
    Write-Host "Gradle wrapper already present at $gradleWrapper"
    exit 0
}

function Run-GradleWrapper {
    param($gradleCmd)
    Push-Location $backendDir
    & $gradleCmd wrapper
    $rc = $LASTEXITCODE
    Pop-Location
    return $rc
}

if (Get-Command gradle -ErrorAction SilentlyContinue) {
    Write-Host "Gradle found. Generating wrapper..."
    $rc = Run-GradleWrapper "gradle"
    if ($rc -eq 0) { Write-Host "Wrapper generated."; exit 0 }
}

# Download Gradle binary if gradle not present
$gradleVersion = "8.6"
$tmp = Join-Path $PSScriptRoot "..\tools\gradle"
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
$zip = Join-Path $tmp "gradle-$gradleVersion-bin.zip"
if (-Not (Test-Path $zip)) {
    $url = "https://services.gradle.org/distributions/gradle-$gradleVersion-bin.zip"
    Write-Host "Downloading Gradle $gradleVersion from $url"
    try {
        Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
    }
    catch {
        Write-Warning "Invoke-WebRequest failed: $_. Attempting fallback with curl.exe."
        if (Get-Command curl.exe -ErrorAction SilentlyContinue) {
            curl.exe -k -L $url -o $zip
        }
        else {
            throw
        }
    }
}

Write-Host "Extracting Gradle..."
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::ExtractToDirectory($zip, $tmp)

$gradleCmd = Join-Path $tmp "gradle-$gradleVersion\bin\gradle.bat"
Write-Host "Using $gradleCmd to generate wrapper in backend"
$rc = Run-GradleWrapper $gradleCmd
if ($rc -eq 0) { Write-Host "Wrapper generated."; exit 0 }

Write-Error "Failed to generate Gradle wrapper. Please ensure Java is installed and try running 'gradle wrapper' inside the backend directory."
exit 1
