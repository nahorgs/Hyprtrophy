param([switch]$NoOpen)

$ErrorActionPreference = 'Stop'
$mobile = (Resolve-Path (Join-Path $PSScriptRoot '../apps/mobile')).Path
$logs = Join-Path $mobile '.expo/dev/logs'
New-Item -ItemType Directory -Path $logs -Force | Out-Null

function Find-CompatibleNode {
    $candidates = @()
    $installed = Get-Command node.exe -ErrorAction SilentlyContinue
    if ($installed) { $candidates += $installed.Source }
    $candidates += Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe'
    foreach ($candidate in ($candidates | Select-Object -Unique)) {
        if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) { continue }
        try {
            $reported = & $candidate --version 2>$null
            if ($LASTEXITCODE -ne 0) { continue }
            $version = [version]($reported.Trim() -replace '^v', '')
            if (($version.Major -eq 22 -and $version -ge [version]'22.13.0') -or
                ($version.Major -eq 24 -and $version -ge [version]'24.3.0') -or $version.Major -ge 26) { return $candidate }
        } catch { continue }
    }
    throw 'Use a Node.js version supported by Expo SDK 58 (Node 22.13+, 24.3+, or 26+ in the supported major releases), then launch again. Your saved records have not been changed.'
}

function Get-ServicePage([string]$Url) {
    try { return Invoke-WebRequest -Uri $Url -UseBasicParsing -TimeoutSec 3 }
    catch {
        if ($_.Exception.Response) { throw "A service at $Url returned an HTTP error. It was left running; check the port before retrying." }
        return $null
    }
}

function Confirm-Service($Page, [string]$Url, [string]$ExpectedTitle) {
    if ([string]$Page.Content -notmatch $ExpectedTitle) {
        throw "The service at $Url does not look like HypertrophyIQ. It was left untouched."
    }
}

function Start-AppService([string]$Name, [string]$Url, [string]$ExpectedTitle, [string[]]$NodeArguments) {
    $page = Get-ServicePage $Url
    if ($page) {
        Confirm-Service $page $Url $ExpectedTitle
        Write-Host "$Name is already running."
        return
    }
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
    $stdout = Join-Path $logs "$stamp-$Name.stdout.log"
    $stderr = Join-Path $logs "$stamp-$Name.stderr.log"
    $process = Start-Process -FilePath $script:node -ArgumentList $NodeArguments -WorkingDirectory $mobile `
        -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr -PassThru
    Write-Host "Starting $Name..."
    $deadline = [DateTime]::UtcNow.AddSeconds(90)
    while ([DateTime]::UtcNow -lt $deadline) {
        $page = Get-ServicePage $Url
        if ($page) { Confirm-Service $page $Url $ExpectedTitle; return }
        $process.Refresh()
        if ($process.HasExited) { throw "$Name stopped during startup. Read $stderr and $stdout, then retry." }
        Start-Sleep -Milliseconds 500
    }
    throw "$Name has not become ready. Read $stderr and $stdout. No existing process was stopped."
}

try {
    if (-not (Test-Path -LiteralPath (Join-Path $mobile 'node_modules/expo/bin/cli') -PathType Leaf)) {
        throw 'App dependencies are missing. Run npm ci in apps/mobile, then launch again.'
    }
    $script:node = Find-CompatibleNode
    $env:EXPO_NO_TELEMETRY = '1'
    Start-AppService 'app' 'http://localhost:8099/' '<title>HypertrophyIQ</title>' `
        @('node_modules/expo/bin/cli', 'start', '--localhost', '--port', '8099')
    Start-AppService 'viewer' 'http://127.0.0.1:8101/' '<title>HypertrophyIQ.*Mobile viewer</title>' `
        @('scripts/mobile-viewer.cjs')
    Write-Host 'HypertrophyIQ is ready: http://127.0.0.1:8101/'
    Write-Host 'Background servers continue after this launcher closes. Run this launcher again after a restart.'
    if (-not $NoOpen) { Start-Process 'http://127.0.0.1:8101/' }
} catch {
    Write-Host "Could not launch HypertrophyIQ: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
