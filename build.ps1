$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

function Resolve-JdkTool {
    param([string]$ToolName)

    if ($env:JAVA_HOME) {
        $candidate = Join-Path $env:JAVA_HOME "bin\$ToolName.exe"
        if (Test-Path $candidate) {
            return $candidate
        }
    }
    $cmd = Get-Command $ToolName -ErrorAction SilentlyContinue
    if ($cmd -and $cmd.Source -notlike '*\Oracle\Java\javapath\*') {
        return $cmd.Source
    }
    $searchGlobs = @(
        "$env:ProgramFiles\Java\jdk*\bin\$ToolName.exe",
        "$env:ProgramFiles\Eclipse Adoptium\jdk*\bin\$ToolName.exe",
        "$env:ProgramFiles\Microsoft\jdk*\bin\$ToolName.exe",
        "$env:LOCALAPPDATA\jdk*\bin\$ToolName.exe"
    )
    foreach ($glob in $searchGlobs) {
        $found = Get-ChildItem -Path $glob -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
        if ($found) {
            return $found.FullName
        }
    }
    if ($cmd) {
        return $cmd.Source
    }
    return $null
}

$javac = Resolve-JdkTool 'javac'
if (-not $javac) {
    Write-Error 'Could not locate javac. Install JDK 8+ and ensure it is on PATH or JAVA_HOME.'
    exit 1
}

$jar = Resolve-JdkTool 'jar'
if (-not $jar) {
    Write-Error 'Could not locate jar tool. Ensure a full JDK (not JRE) is installed.'
    exit 1
}

if (Test-Path build) {
    Remove-Item -Recurse -Force build
}
New-Item -ItemType Directory -Force -Path build | Out-Null
New-Item -ItemType Directory -Force -Path dist | Out-Null

$sources = Get-ChildItem -Path src -Recurse -Filter *.java | ForEach-Object { $_.FullName }
if (-not $sources) {
    Write-Error 'No Java source files found under src/.'
    exit 1
}

Write-Host "Compiling $($sources.Count) Java sources..."
& $javac -encoding UTF-8 -d build $sources
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}

Write-Host 'Packaging dist/clubhub.jar...'
& $jar cfe dist/clubhub.jar app.ClubHubApp -C build .
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}

Write-Host 'Build complete: dist/clubhub.jar'
Write-Host 'Run with: java -jar dist/clubhub.jar'
