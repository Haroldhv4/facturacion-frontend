[CmdletBinding()]
param(
    [string]$BackendPath = "",
    [ValidateRange(0,65535)][int]$ApiPort = 0,
    [ValidateRange(0,65535)][int]$FrontendPort = 0,
    [switch]$SkipInstall
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
if (!$BackendPath) { $BackendPath = Join-Path $root "../facturacion-backend" }
$runId = [guid]::NewGuid().ToString('N')
$project = 'erp-full-' + $runId
$results = Join-Path $root "acceptance-results/$runId"
New-Item -ItemType Directory -Path $results -Force | Out-Null
$composeFile = Join-Path $PSScriptRoot 'compose.acceptance.yml'
$started = $false
$failure = $null
$cleanupFailure = $null
$report = [ordered]@{ runId=$runId; project=$project; startedAt=[DateTime]::UtcNow.ToString("o"); status="PENDING"; stages=@(); backendCommit=$null; frontendCommit=$null; cleanup="NOT_NEEDED"; powershell=$PSVersionTable.PSVersion.ToString(); frontendDirty=$null; backendDirty=$null }
$envNames = @('ACCEPTANCE_DB_PASSWORD','ACCEPTANCE_PASSWORD','ACCEPTANCE_BACKEND_CONTEXT','ACCEPTANCE_API_PORT','ACCEPTANCE_API_URL','ACCEPTANCE_FRONTEND_URL','ACCEPTANCE_RESULTS','VITE_API_URL','MOCK_FRONTEND_URL')
$savedEnv = @{}
foreach ($name in $envNames) { $savedEnv[$name]=[Environment]::GetEnvironmentVariable($name,'Process') }
function FreePort([int]$requested) {
    $listener = New-Object System.Net.Sockets.TcpListener([Net.IPAddress]::Loopback, $requested)
    try { $listener.Start(); return $listener.LocalEndpoint.Port } finally { $listener.Stop() }
}
function Run([string]$label,[string]$exe,[string[]]$arguments) {
    $previousPreference=$ErrorActionPreference
    try {
        $ErrorActionPreference='Continue'
        & $exe @arguments 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath (Join-Path $results "$label.log") | Out-Host
        $code=$LASTEXITCODE
    } finally { $ErrorActionPreference=$previousPreference }
    $report.stages += @{name=$label;exitCode=$code}
    if ($code -ne 0) { throw "$label failed (exit $code). See acceptance-results/$runId." }
}
Push-Location $root
try {
    # Preflight before any Docker mutation. Never fall back to a development URL.
    $docker = (Get-Command docker -ErrorAction Stop).Source
    $npm = (Get-Command npm.cmd -ErrorAction SilentlyContinue)
    if (!$npm) { $npm=Get-Command npm -ErrorAction Stop }
    $npm=$npm.Source
    $npx = (Get-Command npx.cmd -ErrorAction SilentlyContinue)
    if (!$npx) { $npx=Get-Command npx -ErrorAction Stop }
    $npx=$npx.Source
    $backend = (Resolve-Path -LiteralPath $BackendPath).Path
    if (!(Test-Path -LiteralPath (Join-Path $backend 'Dockerfile'))) { throw 'Backend Dockerfile missing' }
    $report.backendCommit = (& git -C $backend rev-parse HEAD)
    if ($LASTEXITCODE -ne 0) { throw 'Cannot identify backend revision' }
    $report.frontendCommit = (& git rev-parse HEAD)
    if ($LASTEXITCODE -ne 0) { throw 'Cannot identify frontend revision' }
    $report.frontendDirty = [bool](& git status --porcelain)
    $report.backendDirty = [bool](& git -C $backend status --porcelain)
    Run 'docker-info' $docker @('info','--format','{{.OSType}}')
    if ((Get-Content (Join-Path $results 'docker-info.log') -Raw).Trim() -ne 'linux') { throw 'Docker must use Linux containers' }
    Run 'compose-version' $docker @('compose','version')
    if ($ApiPort -ne 0 -and $ApiPort -eq $FrontendPort) { throw "API and frontend ports must differ" }
    $ApiPort = FreePort $ApiPort
    $FrontendPort = FreePort $FrontendPort
    if ($FrontendPort -eq $ApiPort) { throw "Selected ports collide; run acceptance again" }
    $env:ACCEPTANCE_DB_PASSWORD=[guid]::NewGuid().ToString('N')+[guid]::NewGuid().ToString('N')
    $env:ACCEPTANCE_PASSWORD=[guid]::NewGuid().ToString('N')
    $env:ACCEPTANCE_BACKEND_CONTEXT=$backend.Replace('\','/')
    $env:ACCEPTANCE_API_PORT="$ApiPort"
    $env:ACCEPTANCE_API_URL="http://127.0.0.1:$ApiPort"
    $env:ACCEPTANCE_FRONTEND_URL="http://127.0.0.1:$FrontendPort"
    $env:ACCEPTANCE_RESULTS=$results.Replace('\','/')
    $env:VITE_API_URL=$env:ACCEPTANCE_API_URL
    $env:MOCK_FRONTEND_URL=$env:ACCEPTANCE_FRONTEND_URL
    if (!$SkipInstall) {
        Run 'npm-ci' $npm @('ci')
        Run 'browser-install' $npx @('playwright','install','chromium')
    }
    foreach ($stage in @('lint','typecheck','coverage','build','e2e')) { Run $stage $npm @('run',$stage) }
    # The committed Compose file declares only project-scoped, non-external resources.
    $existing=& $docker ps -aq --filter "label=com.docker.compose.project=$project"
    if ($LASTEXITCODE -ne 0 -or $existing) { throw 'Cannot establish exclusive project ownership' }
    $started=$true
    Run 'compose-up' $docker @('compose','-f',$composeFile,'-p',$project,'up','--build','-d')
    $ready=$false
    for ($i=0; $i -lt 90; $i++) {
        try {
            $health=Invoke-RestMethod "$env:ACCEPTANCE_API_URL/actuator/health" -TimeoutSec 3
            if ($health.status -eq 'UP') { $ready=$true; break }
        } catch {}
        Start-Sleep -Seconds 2
    }
    if (!$ready) { throw 'Isolated backend did not become healthy' }
    Run 'e2e-real' $npm @('run','e2e:real')
    $report.status='PASSED'
} catch {
    $failure=$_
    $report.status=if($started){'FAILED'}else{'BLOCKED_OR_PREFLIGHT_FAILED'}
    $report.error=$_.Exception.Message
} finally {
    if ($started) {
        # Only the UUID project generated above; never a caller-supplied project or volume.
        if ($project -notmatch '^erp-full-[a-f0-9]{32}$') { $cleanupFailure='Invalid cleanup project' }
        else {
            $ErrorActionPreference='Continue'
            & $docker compose -f $composeFile -p $project logs --no-color *> (Join-Path $results 'compose.log')
            & $docker compose -f $composeFile -p $project down --volumes --remove-orphans --rmi local *> (Join-Path $results 'cleanup.log')
            if ($LASTEXITCODE -ne 0) { $cleanupFailure='Compose cleanup failed; inspect cleanup.log' }
            else { $report.cleanup='COMPLETED' }
        }
    }
    if ($cleanupFailure) { $report.cleanup=$cleanupFailure; $report.status='FAILED' }
    foreach ($name in $envNames) { [Environment]::SetEnvironmentVariable($name,$savedEnv[$name],'Process') }
    $report.finishedAt=[DateTime]::UtcNow.ToString('o')
    $report | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $results 'summary.json') -Encoding UTF8
    Pop-Location
    Write-Host "Acceptance report: $results/summary.json"
}
if ($failure) { throw $failure }
if ($cleanupFailure) { throw $cleanupFailure }
