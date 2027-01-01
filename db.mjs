import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const dataDirectory = path.resolve(process.env.HAITANG_DATA_DIR || path.join(root, 'data'));
fs.mkdirSync(dataDirectory, { recursive: true });
const databasePath = path.join(dataDirectory, 'haitang.sqlite');
const db = new DatabaseSync(databasePath);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, source TEXT NOT NULL, page_label TEXT NOT NULL,
    body_text TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK(type IN ('unprocessed', 'judgement')), quote TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', display_time TEXT NOT NULL DEFAULT '刚刚',
    local_only INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS questions (
    id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    source_note_id TEXT, content TEXT NOT NULL, generated_by TEXT NOT NULL DEFAULT 'ai',
    display_time TEXT NOT NULL DEFAULT '刚刚', created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS cognition_events (
    id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    note_id TEXT, event_type TEXT NOT NULL, payload_json TEXT NOT NULL DEFAULT '{}', occurred_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS notes_document_idx ON notes(document_id, type, updated_at DESC);
  CREATE INDEX IF NOT EXISTS questions_document_idx ON questions(document_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS events_document_idx ON cognition_events(document_id, occurred_at DESC);
`);

const now = () => new Date().toISOString();
const makeId = prefix => `${prefix}-${crypto.randomUUID()}`;
const insertDocument = db.prepare('INSERT INTO documents (id, title, source, page_label, body_text, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
const insertNote = db.prepare('INSERT INTO notes (id, document_id, type, quote, content, status, display_time, local_only, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
const insertQuestion = db.prepare('INSERT INTO questions (id, document_id, source_note_id, content, generated_by, display_time, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
const setMeta = db.prepare('INSERT OR REPLACE INTO schema_meta (key, value) VALUES (?, ?)');
const getMeta = db.prepare('SELECT value FROM schema_meta WHERE key = ?');

function setSchemaMeta(key, value) { setMeta.run(key, value); }
function getSchemaMeta(key, fallback = '') { return getMeta.get(key)?.value || fallback; }

function seedDemoData() {
  if (db.prepare('SELECT COUNT(*) AS count FROM documents').get().count > 0) return;
  const createdAt = now();
  const documentId = 'doc-demo';
  insertDocument.run(documentId, 'AI时代的判断力', '研究札记 · 2026.12.30', '第 3 页，共 8 页', '', createdAt, createdAt);
  insertNote.run('h1', documentId, 'unprocessed', '每一条新高亮都会先停留在“已标记，未消化”的状态。', '这句话让我想起了自己经常把高亮误认为理解。', 'open', '刚刚', 0, createdAt, createdAt);
  insertNote.run('j1', documentId, 'judgement', '判断力的形成，往往发生在不顺畅的地方。', '我需要把“不顺畅”保留下来，才知道哪些地方真的没有想清楚。', 'open', '今天 15:41', 0, createdAt, createdAt);
  insertNote.run('j2', documentId, 'judgement', 'AI 可以帮助我们提出更好的问题。', '问题卡片的价值不在答案，而在下一次阅读时能否重新打开我的思考。', 'open', '昨天 21:08', 0, createdAt, createdAt);
  insertQuestion.run('q1', documentId, 'h1', '作者在这里的结论，依赖了前面哪一个假设？', 'ai', '刚刚', createdAt);
  insertQuestion.run('q2', documentId, 'h1', '如果把这段论证反过来，什么情况下它仍然成立？', 'ai', '刚刚', createdAt);
  insertQuestion.run('q3', documentId, 'h1', '这条判断和你在第 12 页标记的内容之间，是支持还是张力？', 'ai', '昨天', createdAt);
  setSchemaMeta('version', '1');
  setSchemaMeta('active_document_id', documentId);
}
seedDemoData();

function mapDocument(row) {
  return row ? { id: row.id, title: row.title, source: row.source, pageLabel: row.page_label, bodyText: row.body_text || '' } : null;
}
function mapNote(row) {
  return { id: row.id, type: row.type, time: row.display_time, quote: row.quote, content: row.content, status: row.status, evolution: row.type === 'judgement' };
}
function getDocument(documentId = 'doc-demo') {
  const documentRow = db.prepare('SELECT id, title, source, page_label, body_text FROM documents WHERE id = ?').get(documentId);
  if (!documentRow) return null;
  const unprocessed = db.prepare("SELECT * FROM notes WHERE document_id = ? AND type = 'unprocessed' ORDER BY updated_at DESC").all(documentId).map(mapNote);
  const judgement = db.prepare("SELECT * FROM notes WHERE document_id = ? AND type = 'judgement' ORDER BY updated_at DESC").all(documentId).map(mapNote);
  const questions = db.prepare('SELECT id, content, display_time FROM questions WHERE document_id = ? ORDER BY created_at DESC').all(documentId).map(row => ({ id: row.id, type: 'question', time: row.display_time, content: row.content }));
  return { document: mapDocument(documentRow), notes: { unprocessed, judgement, questions } };
}
export function getBootstrap() {
  const activeDocumentId = getSchemaMeta('active_document_id', 'doc-demo');
  return getDocument(activeDocumentId) || getDocument('doc-demo') || { document: null, notes: { unprocessed: [], judgement: [], questions: [] } };
}
export function getActiveDocumentId() { return getSchemaMeta('active_document_id', 'doc-demo'); }
export function listDocuments() {
  return db.prepare(`SELECT d.id, d.title, d.source, d.page_label, d.updated_at,
    (SELECT COUNT(*) FROM notes n WHERE n.document_id = d.id) AS note_count,
    (SELECT COUNT(*) FROM notes n WHERE n.document_id = d.id AND n.type = 'unprocessed') AS unprocessed_count,
    (SELECT COUNT(*) FROM notes n WHERE n.document_id = d.id AND n.type = 'judgement') AS judgement_count,
    (SELECT COUNT(*) FROM questions q WHERE q.document_id = d.id) AS question_count
    FROM documents d ORDER BY CASE WHEN d.id = ? THEN 0 ELSE 1 END, d.updated_at DESC`).all(getActiveDocumentId())
    .map(row => ({ id: row.id, title: row.title, source: row.source, pageLabel: row.page_label, noteCount: Number(row.note_count) || 0, unprocessedCount: Number(row.unprocessed_count) || 0, judgementCount: Number(row.judgement_count) || 0, questionCount: Number(row.question_count) || 0, updatedAt: row.updated_at }));
}
export function getDocumentById(documentId) { return getDocument(documentId); }
function cleanString(value, fallback = '') { return typeof value === 'string' ? value.trim() : fallback; }
function ensureDocument(documentValue = {}) {
  const id = cleanString(documentValue.id, 'doc-demo');
  const title = cleanString(documentValue.title, '未命名文档');
  const source = cleanString(documentValue.source, '本地文本');
  const pageLabel = cleanString(documentValue.pageLabel, '文本导入');
  const bodyText = cleanString(documentValue.bodyText);
  const timestamp = now();
  db.prepare(`INSERT INTO documents (id, title, source, page_label, body_text, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET title = excluded.title, source = excluded.source, page_label = excluded.page_label, body_text = excluded.body_text, updated_at = excluded.updated_at`).run(id, title, source, pageLabel, bodyText, timestamp, timestamp);
  return id;
}
export function replaceSnapshot(snapshot = {}) {
  const documentId = ensureDocument(snapshot.document);
  const notes = snapshot.notes && typeof snapshot.notes === 'object' ? snapshot.notes : {};
  const timestamp = now();
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('DELETE FROM notes WHERE document_id = ?').run(documentId);
    db.prepare('DELETE FROM questions WHERE document_id = ?').run(documentId);
    const noteIds = new Set();
    for (const type of ['unprocessed', 'judgement']) {
      for (const note of Array.isArray(notes[type]) ? notes[type] : []) {
        const id = cleanString(note.id, makeId(type === 'judgement' ? 'j' : 'h'));
        const content = cleanString(note.content);
        if (!content) continue;
        if (noteIds.has(id)) continue;
        noteIds.add(id);
        const status = type === 'judgement' && note.status === 'settled' ? 'settled' : 'open';
        insertNote.run(id, documentId, type, cleanString(note.quote), content, status, cleanString(note.time, '刚刚'), 0, timestamp, timestamp);
      }
    }
    const questionIds = new Set();
    for (const question of Array.isArray(notes.questions) ? notes.questions : []) {
      const content = cleanString(question.content);
      if (!content) continue;
      const id = cleanString(question.id, makeId('q'));
      if (questionIds.has(id)) continue;
      questionIds.add(id);
      insertQuestion.run(id, documentId, null, content, 'ai', cleanString(question.time, '刚刚'), timestamp);
    }
    db.prepare('INSERT INTO cognition_events (id, document_id, event_type, payload_json, occurred_at) VALUES (?, ?, ?, ?, ?)').run(makeId('event'), documentId, 'snapshot_sync', JSON.stringify({ source: 'browser' }), timestamp);
    setSchemaMeta('active_document_id', documentId);
    db.exec('COMMIT');
  } catch (error) { db.exec('ROLLBACK'); throw error; }
  return getDocument(documentId);
}
export function addDocument({ title, source = '本地文本', pageLabel = '文本导入', bodyText = '', quote = '', content = '' } = {}) {
  const documentId = makeId('doc');
  const timestamp = now();
  insertDocument.run(documentId, cleanString(title, '未命名文档'), cleanString(source, '本地文本'), cleanString(pageLabel, '文本导入'), cleanString(bodyText), timestamp, timestamp);
  if (cleanString(quote) || cleanString(content)) insertNote.run(makeId('h'), documentId, 'unprocessed', cleanString(quote), cleanString(content, '等待你的判断。'), 'open', '刚刚', 0, timestamp, timestamp);
  setSchemaMeta('active_document_id', documentId);
  return getDocument(documentId);
}
export function updateNoteStatus(noteId, status) {
  const normalizedStatus = status === 'settled' ? 'settled' : 'open';
  const updatedAt = now();
  const result = db.prepare('UPDATE notes SET status = ?, updated_at = ? WHERE id = ?').run(normalizedStatus, updatedAt, noteId);
  if (!result.changes) return null;
  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(noteId);
  db.prepare('INSERT INTO cognition_events (id, document_id, note_id, event_type, payload_json, occurred_at) VALUES (?, ?, ?, ?, ?, ?)').run(makeId('event'), note.document_id, noteId, 'status_change', JSON.stringify({ status: normalizedStatus }), updatedAt);
  return mapNote(note);
}
export function searchNotes(query = '') {
  const normalized = cleanString(query).toLowerCase();
  if (!normalized) return [];
  const pattern = `%${normalized}%`;
  const notes = db.prepare('SELECT id, type, display_time, quote, content, status FROM notes WHERE lower(content) LIKE ? OR lower(quote) LIKE ? ORDER BY updated_at DESC LIMIT 20').all(pattern, pattern).map(mapNote);
  const questions = db.prepare("SELECT id, 'question' AS type, display_time, '' AS quote, content, 'open' AS status FROM questions WHERE lower(content) LIKE ? ORDER BY created_at DESC LIMIT 20").all(pattern).map(mapNote);
  return [...notes, ...questions].slice(0, 20);
}
export function health() { return { ok: true, database: 'sqlite', schemaVersion: 1, path: databasePath }; }
