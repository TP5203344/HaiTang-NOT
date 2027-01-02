import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addDocument, getActiveDocumentId, getBootstrap, getDocumentById, health, listDocuments, replaceSnapshot, searchNotes, updateNoteStatus } from './db.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml' };
const jsonHeaders = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
function resolveFilePath(requestUrl = '/') {
  let requestedPath;
  try {
    requestedPath = decodeURIComponent(requestUrl.split('?')[0] || '/');
  } catch (_) {
    return null;
  }
  const relativePath = requestedPath === '/' ? 'index.html' : requestedPath.replace(/^\/+/, '');
  const filePath = path.resolve(root, relativePath);
  const relativeToRoot = path.relative(root, filePath);
  if (relativeToRoot === '..' || relativeToRoot.startsWith(`..${path.sep}`) || path.isAbsolute(relativeToRoot)) return null;
  return filePath;
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, jsonHeaders);
  res.end(JSON.stringify(payload));
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 1_000_000) throw new Error('request too large');
  }
  if (!body.trim()) return {};
  const payload = JSON.parse(body);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw Object.assign(new Error('invalid request'), { code: 'INVALID_REQUEST' });
  return payload;
}

async function handleApi(req, res, url) {
  if (!['GET', 'POST', 'PATCH'].includes(req.method)) return sendJson(res, 405, { error: 'method_not_allowed' });
  if (req.method === 'GET' && url.pathname === '/api/health') return sendJson(res, 200, health());
  if (req.method === 'GET' && url.pathname === '/api/bootstrap') return sendJson(res, 200, getBootstrap());
  if (req.method === 'GET' && url.pathname === '/api/documents') return sendJson(res, 200, { activeDocumentId: getActiveDocumentId(), documents: listDocuments() });
  if (req.method === 'GET' && url.pathname === '/api/search') return sendJson(res, 200, { results: searchNotes(url.searchParams.get('q') || '') });
  try {
    if (req.method === 'POST' && url.pathname === '/api/snapshot') return sendJson(res, 200, replaceSnapshot(await readJson(req)));
    if (req.method === 'POST' && url.pathname === '/api/documents') return sendJson(res, 201, addDocument(await readJson(req)));
    const documentMatch = url.pathname.match(/^\/api\/documents\/([^/]+)$/);
    if (req.method === 'GET' && documentMatch) {
      const document = getDocumentById(decodeURIComponent(documentMatch[1]));
      return document ? sendJson(res, 200, document) : sendJson(res, 404, { error: 'document_not_found' });
    }
    const noteMatch = url.pathname.match(/^\/api\/notes\/([^/]+)$/);
    if (req.method === 'PATCH' && noteMatch) {
      const note = updateNoteStatus(decodeURIComponent(noteMatch[1]), (await readJson(req)).status);
      return note ? sendJson(res, 200, note) : sendJson(res, 404, { error: 'note_not_found' });
    }
    return sendJson(res, 404, { error: 'route_not_found' });
  } catch (error) {
    const clientError = error instanceof SyntaxError || error.code === 'INVALID_REQUEST' || error.message === 'request too large';
    return sendJson(res, clientError ? 400 : 500, { error: clientError ? 'invalid_request' : 'server_error' });
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url).catch(() => sendJson(res, 500, { error: 'server_error' }));
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end('Method not allowed');
    return;
  }
  const filePath = resolveFilePath(url.pathname);
  if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  const extension = path.extname(filePath);
  res.writeHead(200, {
    'Content-Type': mime[extension] || 'application/octet-stream',
    'Cache-Control': extension === '.html' ? 'no-cache' : 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff'
  });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(filePath).pipe(res);
});
const port = Number(process.env.PORT) || 4173;
const host = process.env.HOST || '127.0.0.1';
server.listen(port, host, () => console.log(`海棠 prototype on http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${port}`));
