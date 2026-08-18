param(
  [int]$Port = 3000,
  [int]$MaxRetries = 10,
  [int]$RetryDelay = 1000
)

$FrontendDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $FrontendDir

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  FPAS - Faculty Performance Appraisal System" -ForegroundColor Cyan
Write-Host "  Starting Development Server..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check if node_modules exists
if (-not (Test-Path "$FrontendDir\node_modules")) {
  Write-Host "[1/4] Installing dependencies..." -ForegroundColor Yellow
  Set-Location -Path $FrontendDir
  npm install
  if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] npm install failed. Check the error above." -ForegroundColor Red
    exit 1
  }
} else {
  Write-Host "[1/4] Dependencies already installed." -ForegroundColor Green
}

# Step 2: Check if port is in use and find an available one
Write-Host "[2/4] Checking port $Port..." -ForegroundColor Yellow
$originalPort = $Port

while ((Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue) -ne $null) {
  Write-Host "  Port $Port is in use, trying $($Port + 1)..." -ForegroundColor Yellow
  $Port++
}

if ($Port -ne $originalPort) {
  Write-Host "  Using port $Port instead of $originalPort" -ForegroundColor Yellow
  
  $ConfigFile = "$FrontendDir\vite.config.js"
  $Content = Get-Content $ConfigFile -Raw
  $Content = $Content -replace "port: \d+", "port: $Port"
  Set-Content -Path $ConfigFile -Value $Content
  Write-Host "  Updated vite.config.js to use port $Port" -ForegroundColor Yellow
  
  $ViteLog = "$FrontendDir\vite.log"
  if (Test-Path $ViteLog) {
    Remove-Item $ViteLog
  }
} else {
  Write-Host "  Port $Port is available." -ForegroundColor Green
}

# Step 3: Check if server is already running
$existingProcess = Get-Process -Name "node" -ErrorAction SilentlyContinue | Where-Object {
  $_.CommandLine -match "vite" -and $_.CommandLine -match "dev"
}

if ($existingProcess) {
  Write-Host "[3/4] Dev server is already running." -ForegroundColor Green
} else {
  Write-Host "[3/4] Starting Vite dev server on port $Port..." -ForegroundColor Yellow
  Set-Location -Path $FrontendDir

  $logFile = "$FrontendDir\vite.log"
  $startInfo = New-Object System.Diagnostics.ProcessStartInfo
  $startInfo.FileName = "npm"
  $startInfo.Arguments = "run dev"
  $startInfo.WorkingDirectory = $FrontendDir
  $startInfo.UseShellExecute = $false
  $startInfo.RedirectStandardOutput = $true
  $startInfo.RedirectStandardError = $true
  $startInfo.CreateNoWindow = $true

  $process = New-Object System.Diagnostics.Process
  $process.StartInfo = $startInfo
  $process.Start() | Out-Null

  Start-Sleep -Milliseconds 2000
}

# Step 4: Wait for server to be ready
Write-Host "[4/4] Waiting for server to be ready..." -ForegroundColor Yellow
$ready = $false

for ($i = 1; $i -le $MaxRetries; $i++) {
  Start-Sleep -Milliseconds $RetryDelay

  try {
    $response = Invoke-WebRequest -Uri "http://127.0.0.1:$Port" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
      $ready = $true
      break
    }
  } catch {
    if ($i -lt $MaxRetries) {
      Write-Host "  Waiting... (attempt $i/$MaxRetries)" -ForegroundColor DarkYellow
    }
  }
}

Write-Host ""

if ($ready) {
  Write-Host "========================================" -ForegroundColor Green
  Write-Host "  SERVER IS RUNNING!" -ForegroundColor Green
  Write-Host "  URL: http://127.0.0.1:$Port" -ForegroundColor Green
  Write-Host "========================================" -ForegroundColor Green
  Write-Host ""

  Start-Process "http://127.0.0.1:$Port"

  Write-Host "Press Ctrl+C to stop the server." -ForegroundColor Gray
  Write-Host ""

  Wait-Process -Id $process.Id -ErrorAction SilentlyContinue
} else {
  Write-Host "========================================" -ForegroundColor Red
  Write-Host "  FAILED TO START SERVER" -ForegroundColor Red
  Write-Host "========================================" -ForegroundColor Red
  Write-Host ""
  Write-Host "The server did not start within the expected time." -ForegroundColor Yellow
  Write-Host "Check the vite.log file for details: $FrontendDir\vite.log" -ForegroundColor Yellow
  Write-Host ""
  Write-Host "Try running manually:" -ForegroundColor Yellow
  Write-Host "  cd `"$FrontendDir`"" -ForegroundColor White
  Write-Host "  npm run dev" -ForegroundColor White
  exit 1
}
