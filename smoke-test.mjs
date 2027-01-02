import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = file => fs.readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
const html = read('index.html');
const js = read('app.js');
const css = read('styles.css');
const db = read('db.mjs');
const manifest = JSON.parse(read('manifest.webmanifest'));

for (const id of ['syncToggle', 'readerPanelContent', 'questionModal', 'judgementModal', 'backupModal', 'searchModal', 'documentModal', 'documentList', 'documentSearch', 'documentInput', 'exportMarkdown']) {
  assert.match(html, new RegExp(`id="${id}"`), `missing UI id ${id}`);
}
assert.match(html, /id="introSplash"/);
assert.match(html, /id="skipIntro"/);
assert.match(html, /accept="[^"]*\.pdf[^"]*\.docx[^"]*\.xlsx/);
assert.match(html, /class="intro-cinema-frame"/);
assert.match(html, /class="intro-cinema-mark"/);
assert.match(html, /class="intro-cinema-status"/);
assert.doesNotMatch(html, /intro-botanical|botanicalOcclusion|intro-stem|intro-flower/);
for (const functionName of ['normalizeNote', 'normalizeDocument', 'renderStartView', 'saveJudgement', 'saveQuestions', 'exportLocalData', 'exportMarkdown', 'copyCitation', 'importLocalData', 'renderSearchResults', 'importDocument', 'renderUncertaintyView', 'toggleJudgementStatus', 'setSyncMode', 'enableRemoteSync']) {
  assert.match(js, new RegExp(`function ${functionName}\\(`), `missing function ${functionName}`);
}
assert.match(js, /function runIntroAnimation\(/);
assert.match(js, /async function hydrateRemote\(/);
assert.match(js, /fetch\('\/api\/bootstrap'/);
assert.match(js, /fetch\(`\/api\/search\?q=/);
assert.match(js, /function renderImportedPaper\(/);
assert.match(js, /async function selectDocument\(/);
assert.match(js, /const query = \$\('#documentSearch'\)/);
assert.match(js, /data-action="copy-citation"/);
assert.match(js, /event\.key\.toLowerCase\(\) === 'k'/);
assert.match(js, /state\.syncEnabled/);
assert.match(js, /setSyncStatus\('本地草稿 · 仅本地'/);
assert.match(js, /id="notesScroll"/);
assert.match(js, /id="recordButton"/);
assert.match(js, /data-draft-zoom="in"/);
assert.match(js, /id="draftSheet"/);
assert.match(js, /id="backToDraft"/);
assert.match(js, /data-reader-panel="thread"/);
assert.match(js, /extractPdfText\(/);
assert.match(js, /extractWordText\(/);
assert.match(js, /extractExcelText\(/);
assert.doesNotMatch(html, /data-view="thread"|data-view="review"|data-view="uncertainty"/);
assert.match(css, /\.sync-preference/);
for (const vendorFile of ['vendor/mammoth.browser.min.js', 'vendor/xlsx.full.min.js', 'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs', 'vendor/LICENSES.md']) {
  assert.equal(fs.existsSync(new URL(`./${vendorFile}`, import.meta.url)), true, `missing vendor asset ${vendorFile}`);
}
assert.match(js, /class="draft-sheet"/);
assert.doesNotMatch(js, /今日草稿<\/span>|把还没想清楚的地方，<em>|在阅读中开始书写 <span>/);
assert.match(css, /@media \(min-width: 641px\) and \(max-width: 1100px\)/);
assert.match(css, /\.draft-paper-view \.draft-sheet \{ min-height: calc\(100dvh - 178px\); \}/);
assert.doesNotMatch(html, /完全本地模式|你的笔记只在此设备|id="offlineInfo"/);
assert.doesNotMatch(html, /class="sidebar"|class="topbar"/);
assert.doesNotMatch(js, /draft-sheet-lines/);
assert.match(css, /\.focus-mode \.sidebar/);
assert.match(css, /button:focus-visible/);
assert.match(css, /\.intro-splash/);
assert.match(css, /@keyframes intro-cinema-exit/);
assert.match(css, /@keyframes intro-mark-reveal/);
assert.doesNotMatch(css, /@keyframes intro-ink-draw|intro-botanical|intro-flower/);
assert.match(read('sw.js'), /self\.addEventListener\('fetch'/);
assert.match(read('sw.js'), /requestUrl\.search = ''/);
assert.match(read('server.mjs'), /path\.relative\(root, filePath\)/);
assert.match(read('server.mjs'), /url\.pathname\.startsWith\('\/api\/'\)/);
assert.match(read('server.mjs'), /process\.env\.HOST/);
assert.match(db, /CREATE TABLE IF NOT EXISTS documents/);
assert.match(db, /CREATE TABLE IF NOT EXISTS cognition_events/);
assert.match(db, /export function replaceSnapshot\(/);
assert.match(db, /body_text/);
assert.match(db, /export function listDocuments\(/);
assert.equal(manifest.name, '海棠 Not · 判断的痕迹');
assert.equal(fs.existsSync(new URL('./netlify.toml', import.meta.url)), true);
assert.equal(fs.existsSync(new URL('./integration-test.mjs', import.meta.url)), true);
console.log('海棠 smoke test passed');
