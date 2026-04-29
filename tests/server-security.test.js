const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createRequestHandler } = require('../server.js');

const root = process.cwd();

async function run(name, fn) {
  try {
    await fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(error.stack || error.message);
    process.exitCode = 1;
  }
}

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return server.address().port;
}

async function close(server) {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

async function postMultipart(url, fileName, mimeType, content) {
  const form = new FormData();
  form.append('file', new Blob([content], { type: mimeType }), fileName);

  return fetch(url, {
    method: 'POST',
    body: form
  });
}

async function postTboxMultipart(url) {
  const form = new FormData();
  form.append(
    'file',
    new Blob(['fake-xlsx-content'], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }),
    'tbox-demo.xlsx'
  );
  form.append(
    'historyModel',
    new Blob(['{"alpha":0.2,"P":0.5,"n_anchors":8}'], {
      type: 'application/json'
    }),
    'history_alpha_model.json'
  );
  form.append(
    'vehicleModels',
    new Blob(['{"alpha":0.18,"P":0.4,"n_anchors":12,"vehicle_model":"SUV-A"}'], {
      type: 'application/json'
    }),
    'suv_a_model.json'
  );
  form.append('vehicleModel', 'SUV-A');
  form.append('mergeVehicleModels', 'on');

  return fetch(url, {
    method: 'POST',
    body: form
  });
}

(async () => {
  await run('server serves integrated sketch-mentor shell with proxy shim', async () => {
    const server = http.createServer(createRequestHandler({ rootDir: root }));
    const port = await listen(server);

    try {
      const response = await fetch(`http://127.0.0.1:${port}/sketch-mentor/index.html`);
      const html = await response.text();
      const bundleMatch = html.match(/\.\/assets\/([^"]+\.js)/);

      assert.equal(response.status, 200);
      assert.match(html, /\/api\/bailian\/chat/);
      assert.doesNotMatch(html, /type="module"/);

      if (bundleMatch) {
        const bundleResponse = await fetch(`http://127.0.0.1:${port}/sketch-mentor/assets/${bundleMatch[1]}`);
        const bundleText = await bundleResponse.text();

        assert.equal(bundleResponse.status, 200);
        assert.match(bundleText, /\/api\/bailian\/chat/);
      }
    } finally {
      await close(server);
    }
  });

  await run('server serves sketch-mentor directory indexes', async () => {
    const server = http.createServer(createRequestHandler({ rootDir: root }));
    const port = await listen(server);

    try {
      const response = await fetch(`http://127.0.0.1:${port}/sketch-mentor/`);
      const html = await response.text();

      assert.equal(response.status, 200);
      assert.match(html, /<title>Sketch Mentor<\/title>/);
    } finally {
      await close(server);
    }
  });

  await run('server proxy forwards payload with server-side authorization only', async () => {
    let seenAuthorization = null;
    let seenPayload = null;

    const upstream = http.createServer(async (req, res) => {
      seenAuthorization = req.headers.authorization || null;
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      seenPayload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          choices: [{ message: { content: 'ok' } }]
        })
      );
    });

    const upstreamPort = await listen(upstream);
    const site = http.createServer(
      createRequestHandler({
        rootDir: root,
        bailianApiKey: 'server-secret',
        bailianBaseUrl: `http://127.0.0.1:${upstreamPort}`
      })
    );
    const sitePort = await listen(site);

    try {
      const payload = {
        model: 'qwen-plus',
        max_tokens: 32,
        messages: [
          { role: 'system', content: 'system prompt' },
          { role: 'user', content: [{ type: 'text', text: 'hello' }] }
        ]
      };

      const response = await fetch(`http://127.0.0.1:${sitePort}/api/bailian/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer should-not-pass-through'
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      assert.equal(response.status, 200);
      assert.equal(data.choices[0].message.content, 'ok');
      assert.equal(seenAuthorization, 'Bearer server-secret');
      assert.deepEqual(seenPayload, payload);
    } finally {
      await close(site);
      await close(upstream);
    }
  });

  await run('generic AI route reuses server proxy and injects server-side default model', async () => {
    let seenAuthorization = null;
    let seenPayload = null;

    const upstream = http.createServer(async (req, res) => {
      seenAuthorization = req.headers.authorization || null;
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      seenPayload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }));
    });

    const upstreamPort = await listen(upstream);
    const site = http.createServer(
      createRequestHandler({
        rootDir: root,
        bailianApiKey: 'server-secret',
        bailianBaseUrl: `http://127.0.0.1:${upstreamPort}`,
        bailianModel: 'server-default-model'
      })
    );
    const sitePort = await listen(site);

    try {
      const response = await fetch(`http://127.0.0.1:${sitePort}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          max_tokens: 32,
          messages: [{ role: 'user', content: 'hello' }]
        })
      });

      assert.equal(response.status, 200);
      assert.equal(seenAuthorization, 'Bearer server-secret');
      assert.equal(seenPayload.model, 'server-default-model');
      assert.equal(seenPayload.messages[0].content, 'hello');
    } finally {
      await close(site);
      await close(upstream);
    }
  });

  await run('generic Vercel AI route delegates to the server-side chat function', () => {
    const apiSource = fs.readFileSync(path.join(root, 'api/ai/chat.js'), 'utf8');

    assert.match(apiSource, /require\('\.\.\/bailian\/chat\.js'\)/);
  });

  await run('integrated bundle does not contain leaked api key or local file fallback', () => {
    const assetDir = path.join(root, 'sketch-mentor/assets');
    const bundleName = fs.readdirSync(assetDir).find((file) => /^index-.*\.js$/.test(file));
    assert.ok(bundleName, 'expected a sketch-mentor JS bundle');
    const bundlePath = path.join(assetDir, bundleName);
    const bundle = fs.readFileSync(bundlePath, 'utf8');

    assert.doesNotMatch(bundle, /sk-bfb480bf0e4540d0b1c0729a7f02f3aa/);
    assert.doesNotMatch(bundle, /file:\/\/\/C:\/Users\/86189\/Desktop/);
    assert.match(bundle, /\.\.\/index\.html/);
  });

  await run('vercel bailian function keeps secrets server-side', () => {
    const apiSource = fs.readFileSync(path.join(root, 'api/bailian/chat.js'), 'utf8');

    assert.match(apiSource, /process\.env\.BAILIAN_API_KEY/);
    assert.doesNotMatch(apiSource, /sk-bfb480bf0e4540d0b1c0729a7f02f3aa/);
  });

  await run('upload endpoint streams a single file to the configured storage adapter', async () => {
    const uploads = [];
    const server = http.createServer(
      createRequestHandler({
        rootDir: root,
        uploadFile: async (file) => {
          uploads.push(file);
          return {
            objectKey: `uploads/${file.fileName}`,
            url: `https://upload.example.com/uploads/${file.fileName}`
          };
        }
      })
    );
    const port = await listen(server);

    try {
      const response = await postMultipart(
        `http://127.0.0.1:${port}/api/upload`,
        'demo.txt',
        'text/plain',
        'hello upload'
      );
      const data = await response.json();

      assert.equal(response.status, 200);
      assert.equal(data.success, true);
      assert.equal(data.fileName, 'demo.txt');
      assert.equal(data.objectKey, 'uploads/demo.txt');
      assert.equal(data.url, 'https://upload.example.com/uploads/demo.txt');
      assert.equal(uploads.length, 1);
      assert.equal(uploads[0].mimeType, 'text/plain');
      assert.equal(uploads[0].buffer.toString('utf8'), 'hello upload');
    } finally {
      await close(server);
    }
  });

  await run('upload endpoint rejects unsupported file types before storage upload', async () => {
    let attemptedUpload = false;
    const server = http.createServer(
      createRequestHandler({
        rootDir: root,
        uploadFile: async () => {
          attemptedUpload = true;
          return { objectKey: 'unused', url: 'unused' };
        }
      })
    );
    const port = await listen(server);

    try {
      const response = await postMultipart(
        `http://127.0.0.1:${port}/api/upload`,
        'malware.exe',
        'application/x-msdownload',
        'bad'
      );
      const data = await response.json();

      assert.equal(response.status, 400);
      assert.match(data.error, /unsupported/i);
      assert.equal(attemptedUpload, false);
    } finally {
      await close(server);
    }
  });

  await run('tbox detection endpoint accepts Excel logs and returns analysis artifacts', async () => {
    const detections = [];
    const server = http.createServer(
      createRequestHandler({
        rootDir: root,
        detectTboxFile: async (file) => {
          detections.push(file);
          return {
            success: true,
            fileName: file.fileName,
            eventCount: 2,
            highestConfidence: '高置信度碰撞事故',
            reports: [
              { label: 'Excel 报告', url: '/tbox-results/job-1/imr_event_report.xlsx' },
              { label: 'IMR 诊断图', url: '/tbox-results/job-1/imr_diagnostics.png' }
            ],
            events: [
              { confidence: '高置信度碰撞事故', speedDrop: 31.2 },
              { confidence: '中置信度碰撞事故', speedDrop: 22.4 }
            ]
          };
        }
      })
    );
    const port = await listen(server);

    try {
      const response = await postMultipart(
        `http://127.0.0.1:${port}/api/tbox-detect`,
        'tbox-demo.xlsx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'fake-xlsx-content'
      );
      const data = await response.json();

      assert.equal(response.status, 200);
      assert.equal(data.success, true);
      assert.equal(data.eventCount, 2);
      assert.equal(data.highestConfidence, '高置信度碰撞事故');
      assert.equal(data.reports.length, 2);
      assert.equal(detections.length, 1);
      assert.equal(detections[0].fileName, 'tbox-demo.xlsx');
      assert.equal(detections[0].buffer.toString('utf8'), 'fake-xlsx-content');
    } finally {
      await close(server);
    }
  });

  await run('tbox detection endpoint passes user model files and merge fields to detector', async () => {
    let seenFile = null;
    let seenOptions = null;
    const server = http.createServer(
      createRequestHandler({
        rootDir: root,
        detectTboxFile: async (file, options) => {
          seenFile = file;
          seenOptions = options;
          return {
            success: true,
            fileName: file.fileName,
            eventCount: 0,
            reports: [
              { label: '更新模型', url: '/tbox-results/job-1/tbox-demo_updated_alpha_model.json' }
            ],
            events: []
          };
        }
      })
    );
    const port = await listen(server);

    try {
      const response = await postTboxMultipart(`http://127.0.0.1:${port}/api/tbox-detect`);
      const data = await response.json();

      assert.equal(response.status, 200);
      assert.equal(data.success, true);
      assert.equal(seenFile.fileName, 'tbox-demo.xlsx');
      assert.equal(seenOptions.fields.vehicleModel, 'SUV-A');
      assert.equal(seenOptions.fields.mergeVehicleModels, 'on');
      assert.equal(seenOptions.files.historyModel.length, 1);
      assert.equal(seenOptions.files.historyModel[0].fileName, 'history_alpha_model.json');
      assert.equal(seenOptions.files.vehicleModels.length, 1);
      assert.equal(seenOptions.files.vehicleModels[0].fileName, 'suv_a_model.json');
    } finally {
      await close(server);
    }
  });

  await run('visitor logger records page and api traffic while skipping health checks', async () => {
    const tempRoot = fs.mkdtempSync(path.join(root, '.tmp-visitor-log-'));
    const visitorLogPath = path.join(tempRoot, 'visitor-events.jsonl');
    const server = http.createServer(
      createRequestHandler({
        rootDir: root,
        visitorLogPath,
        uploadFile: async (file) => ({
          objectKey: `uploads/${file.fileName}`,
          url: `https://upload.example.com/uploads/${file.fileName}`
        })
      })
    );
    const port = await listen(server);

    try {
      const homeResponse = await fetch(`http://127.0.0.1:${port}/`, {
        headers: {
          Referer: 'https://example.com/start',
          'User-Agent': 'visitor-test'
        }
      });
      assert.equal(homeResponse.status, 200);

      const uploadResponse = await postMultipart(
        `http://127.0.0.1:${port}/api/upload`,
        'demo.txt',
        'text/plain',
        'hello upload'
      );
      assert.equal(uploadResponse.status, 200);

      const healthResponse = await fetch(`http://127.0.0.1:${port}/healthz`);
      assert.equal(healthResponse.status, 200);

      await new Promise((resolve) => setTimeout(resolve, 100));

      const logLines = fs.readFileSync(visitorLogPath, 'utf8').trim().split(/\r?\n/).filter(Boolean);
      const events = logLines.map((line) => JSON.parse(line));

      assert.equal(events.length, 2);
      assert.equal(events[0].path, '/');
      assert.equal(events[0].referer, 'https://example.com/start');
      assert.equal(events[0].userAgent, 'visitor-test');
      assert.equal(events[1].path, '/api/upload');
      assert.ok(events.every((event) => event.path !== '/healthz'));
    } finally {
      await close(server);
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });
})();
