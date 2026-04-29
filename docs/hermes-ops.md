# Hermes Ops

This project now writes lightweight visitor events to:

```text
/srv/amon/data/visitor-events.jsonl
```

Each line is JSON and includes:

- timestamp
- request path
- HTTP status
- request duration
- client IP
- user agent
- referer

Static assets, `/healthz`, and generated TBOX report files are skipped so the log stays focused on real visits and API use.

## Visitor Summary

```bash
cd /srv/amon
node scripts/visitor_summary.js
node scripts/visitor_summary.js --hours=168 --limit=12
node scripts/visitor_summary.js --json
```

This gives Hermes a quick summary of:

- total visits in the window
- unique IP count
- top pages
- top API routes
- top referrers
- recent visits

## Server Snapshot

```bash
cd /srv/amon
node scripts/server_snapshot.js
node scripts/server_snapshot.js --json
```

This reports:

- hostname
- nginx status
- uptime
- disk usage
- memory usage
- PM2 app status

## Good Hermes Prompts

Use Hermes for short operational prompts such as:

```text
检查 amon 网站现在是否在线，并总结最近 24 小时访客情况。
```

```text
看一下服务器健康状态，如果 nginx 或 pm2 有异常就告诉我。
```

```text
汇总最近 7 天访问最多的页面和来源。
```
