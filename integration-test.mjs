import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'haitang-integration-'));
const port = 4300 + Math.floor(Math.random() * 400);
const child = spawn(process.execPath, ['server.mjs'], {
  cwd: root,
  env: { ...process.env, PORT: String(port), HAITANG_DATA_DIR: dataDirectory },
  stdio: ['ignore', 'pipe', 'pipe']
});
const base = `http://127.0.0.1:${port}`;

async function waitForHealth() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const response = await fetch(`${base}/api/health`);
      if (response.ok) return response.json();
    } catch (_) {}
    await new Promise(resolve => setTimeout(resolve, 80));
  }
  throw new Error('server did not become ready');
}

try {
  const health = await waitForHealth();
  assert.equal(health.ok, true);
  assert.equal(health.database, 'sqlite');

  const methodNotAllowed = await fetch(`${base}/api/health`, { method: 'DELETE' });
  assert.equal(methodNotAllowed.status, 405);

  const invalidSnapshot = await fetch(`${base}/api/snapshot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '[]'
  });
  assert.equal(invalidSnapshot.status, 400);

  const bootstrap = await (await fetch(`${base}/api/bootstrap`)).json();
  assert.equal(bootstrap.document.id, 'doc-demo');
  assert.equal(bootstrap.notes.unprocessed.length, 1);

  const documentIndex = await (await fetch(`${base}/api/documents`)).json();
  assert.equal(documentIndex.activeDocumentId, 'doc-demo');
  assert.equal(documentIndex.documents[0].id, 'doc-demo');
  assert.equal(documentIndex.documents[0].unprocessedCount, 1);
  assert.equal(documentIndex.documents[0].judgementCount, 2);
  assert.equal(documentIndex.documents[0].questionCount, 3);
  const demoDocument = await (await fetch(`${base}/api/documents/doc-demo`)).json();
  assert.equal(demoDocument.document.title, 'AI时代的判断力');

  const search = await (await fetch(`${base}/api/search?q=不顺畅`)).json();
  assert.equal(search.results.length, 1);
  assert.equal(search.results[0].id, 'j1');

  const snapshot = {
    document: { ...bootstrap.document, id: 'doc-integration', title: '集成测试工作区', bodyText: '第一段正文。\n\n第二段正文。' },
    notes: {
      unprocessed: [{ ...bootstrap.notes.unprocessed[0], id: 'h-integration' }],
      judgement: bootstrap.notes.judgement.map((note, index) => ({ ...note, id: `j-integration-${index}`, status: index === 0 ? 'settled' : note.status })),
      questions: bootstrap.notes.questions.map((note, index) => ({ ...note, id: `q-integration-${index}` }))
    },
    aiEnabled: false
  };
  const saved = await (await fetch(`${base}/api/snapshot`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(snapshot) })).json();
  assert.equal(saved.notes.judgement[0].status, 'settled');

  const activeWorkspace = await (await fetch(`${base}/api/bootstrap`)).json();
  assert.equal(activeWorkspace.document.id, 'doc-integration');
  assert.equal(activeWorkspace.document.title, '集成测试工作区');
  assert.equal(activeWorkspace.document.bodyText, '第一段正文。\n\n第二段正文。');
  const activeDocument = await (await fetch(`${base}/api/documents/doc-integration`)).json();
  assert.equal(activeDocument.document.bodyText, '第一段正文。\n\n第二段正文。');
  const activeIndex = await (await fetch(`${base}/api/documents`)).json();
  assert.equal(activeIndex.activeDocumentId, 'doc-integration');
  assert.equal(activeIndex.documents[0].unprocessedCount, 1);
  assert.equal(activeIndex.documents[0].judgementCount, 2);
  assert.equal(activeIndex.documents[0].questionCount, 3);

  const updated = await (await fetch(`${base}/api/notes/j-integration-0`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'open' }) })).json();
  assert.equal(updated.status, 'open');

  const created = await (await fetch(`${base}/api/documents`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: '集成测试文档', bodyText: '这是新文档正文。', quote: '测试高亮', content: '等待判断' }) })).json();
  assert.equal(created.document.title, '集成测试文档');
  assert.equal(created.document.bodyText, '这是新文档正文。');
  assert.equal(created.notes.unprocessed.length, 1);
  const createdWorkspace = await (await fetch(`${base}/api/bootstrap`)).json();
  assert.equal(createdWorkspace.document.id, created.document.id);
  const createdIndex = await (await fetch(`${base}/api/documents`)).json();
  assert.equal(createdIndex.activeDocumentId, created.document.id);
  assert.equal(fs.existsSync(path.join(dataDirectory, 'haitang.sqlite')), true);
  console.log('海棠 integration test passed');
} finally {
  if (child.exitCode === null) {
    await new Promise(resolve => {
      child.once('close', resolve);
      child.kill();
    });
  }
  fs.rmSync(dataDirectory, { recursive: true, force: true, maxRetries: 4, retryDelay: 50 });
}
