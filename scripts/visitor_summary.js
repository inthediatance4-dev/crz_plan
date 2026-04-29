#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

function parseArgs(argv) {
  const options = {
    hours: 24,
    limit: 8,
    json: false,
    logPath: process.env.VISITOR_LOG_PATH || path.join(__dirname, '..', 'data', 'visitor-events.jsonl')
  };

  for (const arg of argv) {
    if (arg === '--json') {
      options.json = true;
      continue;
    }

    if (arg.startsWith('--hours=')) {
      options.hours = Number(arg.split('=')[1]) || options.hours;
      continue;
    }

    if (arg.startsWith('--limit=')) {
      options.limit = Number(arg.split('=')[1]) || options.limit;
      continue;
    }

    if (arg.startsWith('--log=')) {
      options.logPath = path.resolve(arg.split('=')[1] || options.logPath);
    }
  }

  return options;
}

function maskIp(ip) {
  if (!ip) {
    return 'unknown';
  }

  if (ip.includes('.')) {
    const parts = ip.split('.');
    return `${parts[0]}.${parts[1]}.${parts[2]}.x`;
  }

  if (ip.includes(':')) {
    return `${ip.split(':').slice(0, 3).join(':')}::*`;
  }

  return ip;
}

function collectCounts(items, getter) {
  const counts = new Map();
  for (const item of items) {
    const key = getter(item);
    if (!key) {
      continue;
    }
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
    .map(([key, count]) => ({ key, count }));
}

function loadEvents(logPath, sinceIso) {
  if (!fs.existsSync(logPath)) {
    return [];
  }

  const lines = fs.readFileSync(logPath, 'utf8').split(/\r?\n/).filter(Boolean);
  const since = Date.parse(sinceIso);
  const events = [];

  for (const line of lines) {
    try {
      const event = JSON.parse(line);
      if (!event.ts || Number.isNaN(Date.parse(event.ts))) {
        continue;
      }
      if (Date.parse(event.ts) < since) {
        continue;
      }
      events.push(event);
    } catch (error) {
      // Ignore malformed lines to keep the summary resilient.
    }
  }

  return events;
}

function summarize(events, hours, limit, logPath) {
  const uniqueIps = new Set(events.map((event) => event.ip).filter(Boolean));
  const pageViews = events.filter((event) => !event.path.startsWith('/api/'));
  const apiCalls = events.filter((event) => event.path.startsWith('/api/'));
  const recent = [...events]
    .sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts))
    .slice(0, limit)
    .map((event) => ({
      ts: event.ts,
      path: event.path,
      status: event.status,
      ip: maskIp(event.ip),
      referer: event.referer || '-'
    }));

  return {
    windowHours: hours,
    source: logPath,
    totalEvents: events.length,
    uniqueIps: uniqueIps.size,
    pageViews: pageViews.length,
    apiCalls: apiCalls.length,
    topPages: collectCounts(pageViews, (event) => event.path).slice(0, limit),
    topApis: collectCounts(apiCalls, (event) => event.path).slice(0, limit),
    topReferrers: collectCounts(events, (event) => event.referer || 'direct').slice(0, limit),
    topUserAgents: collectCounts(events, (event) => event.userAgent || 'unknown').slice(0, limit),
    recent
  };
}

function printText(summary) {
  console.log(`Visitor Summary (${summary.windowHours}h)`);
  console.log(`Source: ${summary.source}`);
  console.log(`Events: ${summary.totalEvents}`);
  console.log(`Unique IPs: ${summary.uniqueIps}`);
  console.log(`Page Views: ${summary.pageViews}`);
  console.log(`API Calls: ${summary.apiCalls}`);

  const sections = [
    ['Top Pages', summary.topPages],
    ['Top APIs', summary.topApis],
    ['Top Referrers', summary.topReferrers],
    ['Recent Visits', summary.recent]
  ];

  for (const [title, rows] of sections) {
    console.log(`\n${title}`);
    if (!rows.length) {
      console.log('- none');
      continue;
    }

    for (const row of rows) {
      if ('count' in row) {
        console.log(`- ${row.key}: ${row.count}`);
      } else {
        console.log(`- ${row.ts} ${row.path} ${row.status} ${row.ip} ref=${row.referer}`);
      }
    }
  }
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const since = new Date(Date.now() - options.hours * 60 * 60 * 1000).toISOString();
  const events = loadEvents(options.logPath, since);
  const summary = summarize(events, options.hours, options.limit, options.logPath);

  if (options.json) {
    console.log(JSON.stringify(summary, null, 2));
    return;
  }

  printText(summary);
}

main();
