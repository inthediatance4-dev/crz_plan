const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xls': 'application/vnd.ms-excel',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

const UPLOAD_RULES = {
  maxFileSize: 10 * 1024 * 1024,
  allowedExtensions: new Set([
    '.txt',
    '.pdf',
    '.png',
    '.jpg',
    '.jpeg',
    '.webp',
    '.gif',
    '.zip'
  ]),
  allowedMimeTypes: new Set([
    'text/plain',
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'application/zip',
    'application/x-zip-compressed'
  ])
};

const TBOX_RULES = {
  maxFileSize: 50 * 1024 * 1024,
  allowedExtensions: new Set(['.xlsx', '.xls', '.csv']),
  allowedMimeTypes: new Set([
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/csv',
    'application/octet-stream'
  ])
};

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
      if (!line || line.trim().startsWith('#')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();

    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

function ensureParentDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function normalizeClientIp(value) {
  if (!value) {
    return '';
  }

  const first = String(value).split(',')[0].trim();
  if (first.startsWith('::ffff:')) {
    return first.slice(7);
  }
  return first;
}

function getClientIp(req) {
  return normalizeClientIp(
    req.headers['x-forwarded-for'] ||
    req.headers['x-real-ip'] ||
    req.socket?.remoteAddress ||
    ''
  );
}

function shouldLogVisitorEvent(req) {
  const url = req.url || '';
  const pathname = decodeURIComponent(url.split('?')[0] || '/');
  const ext = path.extname(pathname).toLowerCase();
  const ignoredPaths = new Set(['/healthz', '/favicon.ico']);

  if (ignoredPaths.has(pathname)) {
    return false;
  }

  if (pathname.startsWith('/tbox-results/')) {
    return false;
  }

  if (ext && ext !== '.html') {
    return false;
  }

  return true;
}

function createVisitorLogger(options = {}) {
  const logPath =
    options.visitorLogPath ||
    process.env.VISITOR_LOG_PATH ||
    path.join(options.rootDir || __dirname, 'data', 'visitor-events.jsonl');

  return function logVisitorEvent(req, res, startedAt) {
    if (!shouldLogVisitorEvent(req)) {
      return;
    }

    try {
      ensureParentDir(logPath);
      const url = new URL(req.url || '/', 'http://localhost');
      const event = {
        ts: new Date().toISOString(),
        method: req.method || 'GET',
        path: url.pathname,
        query: url.search || '',
        status: res.statusCode || 0,
        durationMs: Number(process.hrtime.bigint() - startedAt) / 1e6,
        ip: getClientIp(req),
        forwardedFor: normalizeClientIp(req.headers['x-forwarded-for'] || ''),
        userAgent: req.headers['user-agent'] || '',
        referer: req.headers.referer || req.headers.referrer || '',
        host: req.headers.host || ''
      };

      fs.appendFile(logPath, `${JSON.stringify(event)}\n`, (error) => {
        if (error) {
          console.error(`Failed to write visitor event: ${error.message}`);
        }
      });
    } catch (error) {
      console.error(`Failed to log visitor event: ${error.message}`);
    }
  };
}

function json(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readBodyBuffer(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readBody(req) {
  const buffer = await readBodyBuffer(req);
  return buffer.toString('utf8');
}

function getMultipartBoundary(contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
  return match ? (match[1] || match[2] || '').trim() : '';
}

function sanitizeFileName(fileName) {
  return path.basename(fileName || 'upload.bin').replace(/[^a-zA-Z0-9._-]/g, '-');
}

function buildObjectKey(fileName, prefix = 'uploads') {
  const ext = path.extname(fileName).toLowerCase();
  const stem = path.basename(fileName, ext).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 48) || 'file';
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${prefix.replace(/\/+$/, '')}/${stamp}-${suffix}-${stem}${ext}`;
}

function parseMultipartFile(bodyBuffer, contentType) {
  const form = parseMultipartForm(bodyBuffer, contentType);
  const firstField = Object.values(form.files)[0] || [];
  const file = firstField[0];

  if (!file) {
    throw new Error('Missing file field.');
  }

  return file;
}

function parseMultipartForm(bodyBuffer, contentType) {
  const boundary = getMultipartBoundary(contentType);
  if (!boundary) {
    throw new Error('Missing multipart boundary.');
  }

  const raw = bodyBuffer.toString('latin1');
  const parts = raw.split(`--${boundary}`);
  const fields = {};
  const files = {};

  for (const part of parts) {
    const headerEnd = part.indexOf('\r\n\r\n');
    if (headerEnd === -1) {
      continue;
    }

    const headerBlock = part.slice(0, headerEnd);
    const nameMatch = /name="([^"]+)"/i.exec(headerBlock);
    if (!nameMatch) {
      continue;
    }

    const bodyBlock = part.slice(headerEnd + 4).replace(/\r\n--$/, '').replace(/\r\n$/, '');
    const disposition = /filename="([^"]*)"/i.exec(headerBlock);
    const mime = /content-type:\s*([^\r\n;]+)/i.exec(headerBlock);
    const fieldName = nameMatch[1];

    if (!disposition) {
      fields[fieldName] = Buffer.from(bodyBlock, 'latin1').toString('utf8');
      continue;
    }

    const originalName = disposition[1] || 'upload.bin';
    if (!originalName) {
      continue;
    }

    const file = {
      fileName: sanitizeFileName(originalName),
      mimeType: (mime ? mime[1] : 'application/octet-stream').toLowerCase(),
      buffer: Buffer.from(bodyBlock, 'latin1'),
      fieldName
    };

    if (!files[fieldName]) {
      files[fieldName] = [];
    }
    files[fieldName].push(file);
  }

  return { fields, files };
}

function validateUpload(file) {
  const ext = path.extname(file.fileName).toLowerCase();
  if (!UPLOAD_RULES.allowedExtensions.has(ext) || !UPLOAD_RULES.allowedMimeTypes.has(file.mimeType)) {
    return 'Unsupported file type.';
  }

  if (file.buffer.length === 0) {
    return 'Uploaded file is empty.';
  }

  if (file.buffer.length > UPLOAD_RULES.maxFileSize) {
    return 'File exceeds the 10 MB upload limit.';
  }

  return null;
}

function validateTboxFile(file) {
  const ext = path.extname(file.fileName).toLowerCase();
  if (!TBOX_RULES.allowedExtensions.has(ext) || !TBOX_RULES.allowedMimeTypes.has(file.mimeType)) {
    return 'Unsupported TBOX file type. Please upload .xlsx, .xls, or .csv.';
  }

  if (file.buffer.length === 0) {
    return 'Uploaded TBOX file is empty.';
  }

  if (file.buffer.length > TBOX_RULES.maxFileSize) {
    return 'TBOX file exceeds the 50 MB detection limit.';
  }

  return null;
}

function createOssUploader(options = {}) {
  if (typeof options.uploadFile === 'function') {
    return options.uploadFile;
  }

  return async function uploadFile(file) {
    const bucket = options.ossBucket || process.env.OSS_BUCKET || '';
    const region = options.ossRegion || process.env.OSS_REGION || '';
    const endpoint = options.ossEndpoint || process.env.OSS_ENDPOINT || '';
    const accessKeyId = options.ossAccessKeyId || process.env.OSS_ACCESS_KEY_ID || '';
    const accessKeySecret = options.ossAccessKeySecret || process.env.OSS_ACCESS_KEY_SECRET || '';
    const prefix = options.ossUploadPrefix || process.env.OSS_UPLOAD_PREFIX || 'uploads';

    if (!bucket || !region || !accessKeyId || !accessKeySecret) {
      throw new Error('Server is missing OSS upload configuration.');
    }

    const OSS = require('ali-oss');
    const client = new OSS({
      region,
      bucket,
      accessKeyId,
      accessKeySecret,
      endpoint: endpoint || undefined,
      secure: true
    });
    const objectKey = buildObjectKey(file.fileName, prefix);

    await client.put(objectKey, file.buffer, {
      headers: {
        'Content-Type': file.mimeType
      }
    });

    return {
      objectKey,
      url: client.signatureUrl(objectKey, { expires: 3600 })
    };
  };
}

function findDefaultTboxScript() {
  const candidates = [
    process.env.TBOX_DETECTION_SCRIPT,
    path.join(__dirname, 'tbox-collision', 'new_detection.py'),
    'C:\\Users\\86189\\Desktop\\工作1\\原始数据\\new_detection.py'
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate)) || '';
}

function findPreferredTboxScript() {
  const candidates = [
    process.env.TBOX_DETECTION_SCRIPT,
    path.join(__dirname, 'tbox-collision', 'new_detection.py')
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate)) || findDefaultTboxScript();
}

function runProcess(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd || __dirname,
      windowsHide: true
    });
    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
        return;
      }
      const error = new Error(stderr || stdout || `Process exited with code ${code}`);
      error.code = code;
      reject(error);
    });
  });
}

function createTboxDetector(options = {}) {
  if (typeof options.detectTboxFile === 'function') {
    return options.detectTboxFile;
  }

  return async function detectTboxFile(file, detectionOptions = {}) {
    const rootDir = path.resolve(options.rootDir || __dirname);
    const resultsRoot = path.join(rootDir, 'tbox-results');
    const jobId = `${new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14)}-${crypto.randomBytes(3).toString('hex')}`;
    const jobDir = path.join(resultsRoot, jobId);
    const inputPath = path.join(jobDir, file.fileName);
    const runnerPath = path.join(rootDir, 'scripts', 'tbox_detection_runner.py');
    const scriptPath = options.tboxDetectionScript || findPreferredTboxScript();
    const pythonBin =
      options.pythonBin ||
      process.env.PYTHON ||
      process.env.PYTHON_BIN ||
      (process.platform === 'win32' ? 'python' : 'python3');

    if (!scriptPath) {
      throw new Error('Server is missing TBOX detection script configuration.');
    }

    await fs.promises.mkdir(jobDir, { recursive: true });
    await fs.promises.writeFile(inputPath, file.buffer);

    const fields = detectionOptions.fields || {};
    const files = detectionOptions.files || {};
    const historyModel = (files.historyModel || [])[0] || null;
    const vehicleModels = files.vehicleModels || [];
    const historyModelPath = historyModel ? path.join(jobDir, historyModel.fileName) : '';
    const vehicleModelPaths = [];

    if (historyModel) {
      await fs.promises.writeFile(historyModelPath, historyModel.buffer);
    }

    for (const modelFile of vehicleModels) {
      const modelPath = path.join(jobDir, modelFile.fileName);
      await fs.promises.writeFile(modelPath, modelFile.buffer);
      vehicleModelPaths.push(modelPath);
    }

    await runProcess(
      pythonBin,
      [
        runnerPath,
        scriptPath,
        inputPath,
        jobDir,
        historyModelPath,
        fields.vehicleModel || '',
        fields.mergeVehicleModels === 'on' ? '1' : '0',
        JSON.stringify(vehicleModelPaths)
      ],
      { cwd: rootDir }
    );

    const resultPath = path.join(jobDir, 'result.json');
    const result = JSON.parse(await fs.promises.readFile(resultPath, 'utf8'));
    return {
      ...result,
      jobId,
      fileName: file.fileName,
      reports: (result.reports || []).map((report) => ({
        ...report,
        url: `/tbox-results/${jobId}/${report.file}`
      }))
    };
  };
}

async function handleTboxDetection(req, res, options) {
  const contentType = req.headers['content-type'] || '';
  if (!/^multipart\/form-data\b/i.test(contentType)) {
    return json(res, 400, { error: 'TBOX detection requires multipart/form-data.' });
  }

  let file;
  let form;
  try {
    const body = await readBodyBuffer(req);
    form = parseMultipartForm(body, contentType);
    file = (form.files.file || [])[0];
    if (!file) {
      throw new Error('Missing file field.');
    }
  } catch (error) {
    return json(res, 400, { error: error.message || 'Invalid TBOX upload body.' });
  }

  const validationError = validateTboxFile(file);
  if (validationError) {
    return json(res, 400, { error: validationError });
  }

  try {
    const detectTboxFile = createTboxDetector(options);
    const result = await detectTboxFile(file, {
      fields: form.fields,
      files: form.files
    });
    return json(res, 200, {
      success: true,
      fileName: file.fileName,
      ...result
    });
  } catch (error) {
    return json(res, 503, {
      error: error.message || 'Failed to run TBOX collision detection.'
    });
  }
}

async function handleUpload(req, res, options) {
  const contentType = req.headers['content-type'] || '';
  if (!/^multipart\/form-data\b/i.test(contentType)) {
    return json(res, 400, { error: 'Upload requires multipart/form-data.' });
  }

  let file;
  try {
    const body = await readBodyBuffer(req);
    file = parseMultipartFile(body, contentType);
  } catch (error) {
    return json(res, 400, { error: error.message || 'Invalid upload body.' });
  }

  const validationError = validateUpload(file);
  if (validationError) {
    return json(res, 400, { error: validationError });
  }

  try {
    const uploadFile = createOssUploader(options);
    const uploaded = await uploadFile(file);
    return json(res, 200, {
      success: true,
      fileName: file.fileName,
      mimeType: file.mimeType,
      objectKey: uploaded.objectKey,
      url: uploaded.url
    });
  } catch (error) {
    return json(res, 503, {
      error: error.message || 'Failed to upload file.'
    });
  }
}

function resolveStaticPath(rootDir, requestPath) {
  const cleanPath = decodeURIComponent((requestPath || '/').split('?')[0]);
  const normalized = cleanPath === '/' ? '/cover.html' : cleanPath;
  let joined = path.normalize(path.join(rootDir, normalized.replace(/^\/+/, '')));

  if (!joined.startsWith(rootDir)) {
    return null;
  }

  if (fs.existsSync(joined)) {
    try {
      if (fs.statSync(joined).isDirectory()) {
        joined = path.join(joined, 'index.html');
      }
    } catch (error) {
      return null;
    }
  } else if (/[\\\/]$/.test(normalized)) {
    joined = path.join(joined, 'index.html');
  }

  return joined;
}

async function proxyBailian(req, res, options) {
  const apiKey = options.bailianApiKey || process.env.BAILIAN_API_KEY || '';
  const defaultModel = options.bailianModel || process.env.BAILIAN_MODEL || 'qwen-plus';
  const baseUrl =
    (options.bailianBaseUrl || process.env.BAILIAN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1')
      .replace(/\/+$/, '');

  if (!apiKey) {
    return json(res, 503, {
      error: 'Server is missing BAILIAN_API_KEY. Configure it on the server before enabling AI features.'
    });
  }

  let payload;

  try {
    const rawBody = await readBody(req);
    payload = JSON.parse(rawBody || '{}');
  } catch (error) {
    return json(res, 400, { error: 'Invalid JSON payload.' });
  }

  if (!payload.model) {
    payload = { ...payload, model: defaultModel };
  }

  try {
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload)
    });

    const text = await upstream.text();
    let data;

    try {
      data = JSON.parse(text);
    } catch (error) {
      data = { error: text || 'Upstream returned a non-JSON response.' };
    }

    return json(res, upstream.status, data);
  } catch (error) {
    return json(res, 502, {
      error: 'Failed to reach Bailian upstream service.',
      detail: error.message
    });
  }
}

function createRequestHandler(options = {}) {
  const rootDir = path.resolve(options.rootDir || __dirname);
  const logVisitorEvent = createVisitorLogger({ ...options, rootDir });

  return async function requestHandler(req, res) {
    const startedAt = process.hrtime.bigint();
    let logged = false;
    const finalizeLog = () => {
      if (logged) {
        return;
      }
      logged = true;
      logVisitorEvent(req, res, startedAt);
    };
    res.once('finish', finalizeLog);
    res.once('close', finalizeLog);

    if (!req.url) {
      return json(res, 400, { error: 'Missing request URL.' });
    }

    if (req.method === 'POST' && (req.url.startsWith('/api/bailian/chat') || req.url.startsWith('/api/ai/chat'))) {
      return proxyBailian(req, res, options);
    }

    if (req.method === 'POST' && req.url.startsWith('/api/upload')) {
      return handleUpload(req, res, options);
    }

    if (req.method === 'POST' && req.url.startsWith('/api/tbox-detect')) {
      return handleTboxDetection(req, res, options);
    }

    if (req.method === 'GET' && req.url === '/healthz') {
      return json(res, 200, { ok: true });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return json(res, 405, { error: 'Method not allowed.' });
    }

    const filePath = resolveStaticPath(rootDir, req.url);
    if (!filePath) {
      return json(res, 403, { error: 'Forbidden path.' });
    }

    fs.readFile(filePath, (error, buffer) => {
      if (error) {
        if (error.code === 'ENOENT') {
          return json(res, 404, { error: 'Not found.' });
        }

        return json(res, 500, { error: 'Failed to read file.' });
      }

      const ext = path.extname(filePath).toLowerCase();
      const noStoreAssets = new Set(['.html', '.js', '.css', '.json']);
      const cacheControl = noStoreAssets.has(ext)
        ? 'no-store, no-cache, must-revalidate'
        : 'public, max-age=3600';

      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': cacheControl,
        Pragma: 'no-cache',
        Expires: '0'
      });

      if (req.method === 'HEAD') {
        return res.end();
      }

      res.end(buffer);
    });
  };
}

function startServer(options = {}) {
  const port = Number(options.port || process.env.PORT || 8000);
  const host = options.host || process.env.HOST || '127.0.0.1';
  const handler = createRequestHandler(options);
  const server = http.createServer(handler);

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve({ server, port, host }));
  });
}

if (require.main === module) {
  startServer()
    .then(({ host, port }) => {
      console.log(`Site available at http://${host}:${port}/`);
    })
    .catch((error) => {
      console.error(error.stack || error.message);
      process.exitCode = 1;
    });
}

module.exports = {
  createRequestHandler,
  createVisitorLogger,
  createOssUploader,
  createTboxDetector,
  handleUpload,
  handleTboxDetection,
  parseMultipartFile,
  parseMultipartForm,
  proxyBailian,
  resolveStaticPath,
  startServer
};
