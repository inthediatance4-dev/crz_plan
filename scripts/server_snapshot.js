#!/usr/bin/env node

const { execFileSync } = require('node:child_process');

function run(command, args = []) {
  try {
    return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (error) {
    const stderr = error.stderr ? String(error.stderr).trim() : '';
    return stderr || error.message || 'unavailable';
  }
}

function parsePm2(output) {
  try {
    const apps = JSON.parse(output);
    return apps.map((app) => ({
      name: app.name,
      status: app.pm2_env?.status || 'unknown',
      restarts: app.pm2_env?.restart_time ?? 0,
      cpu: app.monit?.cpu ?? 0,
      memoryMb: app.monit?.memory ? Math.round(app.monit.memory / 1024 / 1024) : 0
    }));
  } catch (error) {
    return [];
  }
}

function collectSnapshot() {
  return {
    timestamp: new Date().toISOString(),
    hostname: run('hostname'),
    uptime: run('uptime'),
    nginx: run('systemctl', ['is-active', 'nginx']),
    disk: run('df', ['-h', '/']),
    memory: run('free', ['-m']),
    pm2: parsePm2(run('pm2', ['jlist']))
  };
}

function printText(snapshot) {
  console.log(`Server Snapshot @ ${snapshot.timestamp}`);
  console.log(`Host: ${snapshot.hostname}`);
  console.log(`Nginx: ${snapshot.nginx}`);
  console.log(`Uptime: ${snapshot.uptime}`);
  console.log(`\nDisk`);
  console.log(snapshot.disk);
  console.log(`\nMemory`);
  console.log(snapshot.memory);
  console.log(`\nPM2 Apps`);
  if (!snapshot.pm2.length) {
    console.log('- none');
    return;
  }

  for (const app of snapshot.pm2) {
    console.log(`- ${app.name}: ${app.status}, restarts=${app.restarts}, cpu=${app.cpu}%, memory=${app.memoryMb}MB`);
  }
}

function main() {
  const asJson = process.argv.includes('--json');
  const snapshot = collectSnapshot();

  if (asJson) {
    console.log(JSON.stringify(snapshot, null, 2));
    return;
  }

  printText(snapshot);
}

main();
