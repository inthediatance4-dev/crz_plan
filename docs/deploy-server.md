# Server Deployment

This project runs as a single Node.js service behind Nginx.

## Runtime

- Ubuntu 22.04 or similar Linux host
- Node.js 20+
- Python 3.10+
- Nginx
- PM2

## Environment

Create a production `.env` in the project root with at least:

```env
HOST=127.0.0.1
PORT=8000
BAILIAN_API_KEY=...
BAILIAN_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
BAILIAN_MODEL=qwen-plus
OSS_REGION=...
OSS_BUCKET=...
OSS_ACCESS_KEY_ID=...
OSS_ACCESS_KEY_SECRET=...
OSS_UPLOAD_PREFIX=uploads
PYTHON_BIN=python3
TBOX_DETECTION_SCRIPT=/srv/amon/tbox-collision/new_detection.py
```

Notes:

- `HOST=127.0.0.1` is correct when Nginx and Node run on the same server.
- `TBOX_DETECTION_SCRIPT` should point to the server copy of `new_detection.py`.
- If OSS upload is not configured, `/api/upload` will return a server error.
- If `BAILIAN_API_KEY` is missing, AI chat routes will return a server error.

## OSS Access

Use a dedicated RAM user for server-side uploads instead of the Alibaba Cloud primary account.

- Bucket: `chenyh-0903-upload-20260420`
- Region: `oss-cn-beijing`
- Minimal policy template: [`deploy/oss-policy.json`](/E:/工作1/crz_plan/deploy/oss-policy.json)

The server only needs enough OSS access to upload objects and read upload results.

## First-Time Setup

```bash
sudo apt update
sudo apt install -y nginx python3 python3-pip
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

## App Setup

```bash
sudo mkdir -p /srv/amon
sudo chown -R $USER:$USER /srv/amon
cd /srv/amon
npm install --omit=dev
cp .env.example .env
```

Then edit `.env` with production values.

## Start With PM2

```bash
cd /srv/amon
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

Health check:

```bash
curl http://127.0.0.1:8000/healthz
```

Visitor log:

```bash
tail -f /srv/amon/data/visitor-events.jsonl
```

## Nginx

Copy `deploy/nginx.amon.conf.example` to `/etc/nginx/sites-available/amon` and adjust `server_name`.

```bash
sudo ln -s /etc/nginx/sites-available/amon /etc/nginx/sites-enabled/amon
sudo nginx -t
sudo systemctl reload nginx
```

## Release Checklist

1. Confirm `curl http://127.0.0.1:8000/healthz` returns `{\"ok\":true}`.
2. Open the site through the server IP and check static pages load.
3. Test `/api/ai/chat` with a small payload.
4. Test `/api/upload` with a small image.
5. Test `/api/tbox-detect` with a sample spreadsheet.
6. Confirm `tbox-results/` is writable by the app user.
7. After ICP filing is ready, add the real domain and HTTPS.

## Hermes Maintenance

Once deployed, Hermes can use these local commands on the server:

```bash
cd /srv/amon && node scripts/visitor_summary.js
cd /srv/amon && node scripts/visitor_summary.js --hours=168 --limit=12
cd /srv/amon && node scripts/server_snapshot.js
```

Reference notes live in [`docs/hermes-ops.md`](/E:/工作1/crz_plan/docs/hermes-ops.md).

## Windows Deploy

For repeat deployments from this Windows workspace, use:

```powershell
powershell -ExecutionPolicy Bypass -File .\deploy\deploy.ps1 `
  -HostName 101.200.54.250 `
  -UserName root `
  -DetectorScriptPath "C:\Users\86189\Desktop\工作1\原始数据\new_detection.py"
```

This script:

- packages the project without local junk or large source images
- uploads the release archive over `scp`
- refreshes `/srv/amon`
- reinstalls Node dependencies
- optionally refreshes the Python detector script
- restarts `pm2` and checks `/healthz`
