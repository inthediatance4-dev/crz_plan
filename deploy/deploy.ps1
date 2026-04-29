param(
  [Parameter(Mandatory = $true)]
  [string]$HostName,

  [string]$UserName = "root",
  [string]$RemoteDir = "/srv/amon",
  [string]$RemotePackage = "/root/deploy-package.tar.gz",
  [string]$RemoteDetector = "/root/new_detection.py",
  [string]$DetectorScriptPath = "",
  [switch]$SkipPythonInstall
)

$ErrorActionPreference = "Stop"

function Require-Command {
  param([string]$Name)
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "Missing required command: $Name"
  }
}

Require-Command "tar"
Require-Command "scp"
Require-Command "ssh"

$repoRoot = Split-Path -Parent $PSScriptRoot
$packagePath = Join-Path $repoRoot ".deploy-package.tgz"

$include = @(
  "server.js",
  "package.json",
  "package-lock.json",
  ".env.example",
  ".gitignore",
  "vercel.json",
  "index.html",
  "cover.html",
  "ecosystem.config.js",
  "requirements.txt",
  "deploy",
  "docs",
  "api",
  "assets",
  "art_pic",
  "double-pendulum",
  "flexible-arm",
  "mech-sim",
  "scripts",
  "sketch-mentor",
  "tbox-collision",
  "tests",
  "vehicle-sim",
  "fix_garbled.py",
  "fix_gear.py"
)

$exclude = @(
  "--exclude=.git",
  "--exclude=node_modules",
  "--exclude=.superpowers",
  "--exclude=.worktrees",
  "--exclude=.codex-logs",
  "--exclude=.chrome-*",
  "--exclude=.edge-*",
  "--exclude=.tmp-*",
  "--exclude=tbox-results",
  "--exclude=scripts/__pycache__",
  "--exclude=sketch-mentor-src",
  "--exclude=files.zip",
  "--exclude=deploy-package.tar.gz",
  "--exclude=.deploy-package.tgz",
  "--exclude=art_pic/05b9c9f91e64561ff190366616c23c99.jpg",
  "--exclude=art_pic/38ae674db00a74ec2c1e3d1f6fe094be.jpg",
  "--exclude=art_pic/4ecc73aa6f52aecd1cbe9fcc7e0592ff.jpg",
  "--exclude=art_pic/5a1620b80d7de0bd380533370c603726.jpg",
  "--exclude=art_pic/66d1043b716a74355749734634b30d65.jpg",
  "--exclude=art_pic/6e7ebdd97fa3f05d7132e61330c67e67.jpg",
  "--exclude=art_pic/90513088834ec27519977a3a289d7ffe.jpg",
  "--exclude=art_pic/98212034e8490ea2d1ba2305ce63d60d.jpg",
  "--exclude=art_pic/d9d619174339d9130288bfc3babf9297.jpg",
  "--exclude=art_pic/fed59b28abdbf821b9411f2376769bec.jpg"
)

Push-Location $repoRoot
try {
  if (Test-Path -LiteralPath $packagePath) {
    Remove-Item -LiteralPath $packagePath -Force
  }

  & tar -czf $packagePath @exclude @include

  $target = "$UserName@${HostName}"
  & scp $packagePath "${target}:${RemotePackage}"

  if ($DetectorScriptPath) {
    & scp $DetectorScriptPath "${target}:${RemoteDetector}"
  }

  $remoteCommands = @(
    "set -e",
    "mkdir -p $RemoteDir",
    "tar -xzf $RemotePackage -C $RemoteDir",
    "cd $RemoteDir",
    "npm ci --omit=dev"
  )

  if (-not $SkipPythonInstall) {
    $remoteCommands += @(
      "python3 -m venv $RemoteDir/.venv || true",
      "$RemoteDir/.venv/bin/pip install --upgrade pip",
      "$RemoteDir/.venv/bin/pip install -r $RemoteDir/requirements.txt"
    )
  }

  if ($DetectorScriptPath) {
    $remoteCommands += "cp $RemoteDetector $RemoteDir/tbox-collision/new_detection.py"
  }

  $remoteCommands += @(
    "pm2 start $RemoteDir/ecosystem.config.js || pm2 restart amon-site --update-env",
    "pm2 save",
    "curl -fsS http://127.0.0.1:8000/healthz"
  )

  $joined = ($remoteCommands -join " && ")
  & ssh $target "bash -lc '$joined'"
}
finally {
  Pop-Location
}
