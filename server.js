/**
 * 烟花电商演示 Demo —— 管理端后端（Node.js 原生 http + PostgreSQL）
 *
 * 运行：node server.js   （默认端口 3000，可用 PORT 环境变量覆盖）
 * 数据库连接见 db.js 顶部环境变量说明；表结构见 schema.sql。
 *
 * 商品管理接口：
 *   GET    /api/products          商品列表
 *   GET    /api/products/:id      单个商品详情
 *   PUT    /api/products/:id      更新商品（价格、库存、上下架、套餐、场景等）
 *
 * 静态资源：
 *   GET    /                      前端页面 public/index.html
 *   GET    /assets/*             图片、视频等
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const db = require('./db');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon'
};

function sendJSON(res, status, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function validateProduct(patch) {
  if (patch.price !== undefined && (!(Number(patch.price) >= 0))) return 'price 必须为非负数字';
  if (patch.stock !== undefined && (!(Number(patch.stock) >= 0))) return 'stock 必须为非负数字';
  if (patch.originPrice !== undefined && (!(Number(patch.originPrice) >= 0))) return 'originPrice 必须为非负数字';
  if (patch.packs !== undefined && !Array.isArray(patch.packs)) return 'packs 必须为数组';
  if (patch.scenes !== undefined && !Array.isArray(patch.scenes)) return 'scenes 必须为数组';
  return null;
}

function serveStatic(req, res, urlPath) {
  let filePath = path.join(PUBLIC_DIR, decodeURIComponent(urlPath));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) filePath = path.join(PUBLIC_DIR, 'index.html');
    fs.readFile(filePath, (readErr, data) => {
      if (readErr) { res.writeHead(404); return res.end('Not Found'); }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(data);
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const route = url.pathname;

  try {
    // 商品列表
    if (route === '/api/products' && req.method === 'GET') {
      const data = await db.listProducts();
      return sendJSON(res, 200, { code: 0, data });
    }

    // 单个商品详情 / 更新
    const detail = route.match(/^\/api\/products\/([^/]+)$/);
    if (detail) {
      const id = detail[1];
      if (req.method === 'GET') {
        const p = await db.getProduct(id);
        return p ? sendJSON(res, 200, { code: 0, data: p })
                 : sendJSON(res, 404, { code: 404, msg: 'product not found' });
      }
      if (req.method === 'PUT') {
        let body;
        try { body = await readBody(req); }
        catch (e) { return sendJSON(res, 400, { code: 400, msg: 'invalid JSON body' }); }
        const err = validateProduct(body);
        if (err) return sendJSON(res, 400, { code: 400, msg: err });
        const updated = await db.updateProduct(id, body);
        return updated ? sendJSON(res, 200, { code: 0, data: updated })
                       : sendJSON(res, 404, { code: 404, msg: 'product not found' });
      }
      return sendJSON(res, 405, { code: 405, msg: 'method not allowed' });
    }

    // 前端页面与静态资源
    if (req.method === 'GET') serveStatic(req, res, route === '/' ? 'index.html' : route.slice(1));
    else sendJSON(res, 405, { code: 405, msg: 'method not allowed' });
  } catch (e) {
    console.error('[db error]', e.message);
    sendJSON(res, 503, { code: 503, msg: '数据库暂时不可用', detail: e.message });
  }
});

async function start() {
  await db.init();
  server.listen(PORT, () => {
    console.log(`管理端后端已启动：http://localhost:${PORT}`);
    console.log(`商品接口：http://localhost:${PORT}/api/products`);
  });
}

process.on('SIGTERM', async () => { await db.close(); process.exit(0); });
process.on('SIGINT', async () => { await db.close(); process.exit(0); });

start().catch(e => { console.error('启动失败：', e.message); process.exit(1); });
