const state = {
  activeView: 'start',
  activeTab: 'unprocessed',
  aiEnabled: false,
  syncEnabled: true,
  zoom: 100,
  selectedHighlight: 'h1',
  readerPanel: 'notes',
  recording: false,
  documents: [],
  document: { id: 'doc-demo', title: 'AI时代的判断力', source: '研究札记 · 2026.12.30', pageLabel: '第 3 页，共 8 页', bodyText: '' },
  notes: {
    unprocessed: [
      { id: 'h1', type: 'unprocessed', time: '刚刚', quote: '每一条新高亮都会先停留在“已标记，未消化”的状态。', content: '这句话让我想起了自己经常把高亮误认为理解。', actions: ['写判断', '追问提示'] }
    ],
    judgement: [
      { id: 'j1', type: 'judgement', time: '今天 15:41', quote: '判断力的形成，往往发生在不顺畅的地方。', content: '我需要把“不顺畅”保留下来，才知道哪些地方真的没有想清楚。', evolution: true, status: 'open' },
      { id: 'j2', type: 'judgement', time: '昨天 21:08', quote: 'AI 可以帮助我们提出更好的问题。', content: '问题卡片的价值不在答案，而在下一次阅读时能否重新打开我的思考。', evolution: true, status: 'open' }
    ],
    questions: [
      { id: 'q1', type: 'question', time: '刚刚', content: '作者在这里的结论，依赖了前面哪一个假设？' },
      { id: 'q2', type: 'question', time: '刚刚', content: '如果把这段论证反过来，什么情况下它仍然成立？' },
      { id: 'q3', type: 'question', time: '昨天', content: '这条判断和你在第 12 页标记的内容之间，是支持还是张力？' }
    ]
  }
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const noteTypeByBucket = { unprocessed: 'unprocessed', judgement: 'judgement', questions: 'question' };
const supportedFileKinds = new Set(['txt', 'md', 'pdf', 'doc', 'docx', 'xls', 'xlsx']);

function normalizeNote(note, bucket, index) {
  if (!note || typeof note !== 'object') return null;
  const type = noteTypeByBucket[bucket];
  const content = typeof note.content === 'string' ? note.content.trim() : '';
  const quote = typeof note.quote === 'string' ? note.quote.trim() : '';
  if (!content && !quote) return null;
  return {
    ...note,
    id: typeof note.id === 'string' && note.id.trim() ? note.id : `${type}-${Date.now()}-${index}`,
    type,
    time: typeof note.time === 'string' && note.time.trim() ? note.time : '刚刚',
    quote,
    content,
    ...(bucket === 'judgement' ? { createdBy: 'user' } : {}),
    ...(bucket === 'judgement' ? { status: note.status === 'settled' ? 'settled' : 'open' } : {})
  };
}

function normalizeNoteList(value, bucket, fallback = []) {
  if (!Array.isArray(value)) return fallback;
  return value.map((note, index) => normalizeNote(note, bucket, index)).filter(Boolean);
}

function normalizeDocument(documentValue, fallback = state.document) {
  if (!documentValue || typeof documentValue !== 'object') return fallback;
  return {
    id: typeof documentValue.id === 'string' && documentValue.id.trim() ? documentValue.id.trim() : fallback.id,
    title: typeof documentValue.title === 'string' && documentValue.title.trim() ? documentValue.title.trim() : fallback.title,
    source: typeof documentValue.source === 'string' && documentValue.source.trim() ? documentValue.source.trim() : fallback.source,
    pageLabel: typeof documentValue.pageLabel === 'string' && documentValue.pageLabel.trim() ? documentValue.pageLabel.trim() : fallback.pageLabel,
    bodyText: typeof documentValue.bodyText === 'string' ? documentValue.bodyText : (fallback.bodyText || '')
  };
}

function syncNavigation(view = state.activeView) {
  $$('.nav-item').forEach(item => {
    const active = item.dataset.view === view;
    item.classList.toggle('active', active);
    if (active) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
}

function syncTopbar(view = state.activeView) {
  const breadcrumb = $('.breadcrumb');
  if (!breadcrumb) return;
  const lead = $('span:first-child', breadcrumb);
  const separator = $('.breadcrumb-separator', breadcrumb);
  const title = $('strong', breadcrumb);
  if (view === 'start') {
    if (lead) lead.textContent = '开始';
    if (separator) separator.textContent = '';
    if (title) title.textContent = '海棠 Not';
    return;
  }
  if (lead) lead.textContent = '正在阅读';
  if (separator) separator.textContent = '/';
  if (title) title.textContent = state.document.title;
}

function syncDocumentRow() {
  const row = $('.document-row');
  if (!row) return;
  row.dataset.documentId = state.document.id;
  row.classList.add('active');
  const icon = $('.document-icon', row);
  const title = $('.document-copy strong', row);
  const meta = $('.document-copy small', row);
  if (icon) icon.textContent = documentTypeLabel(state.document.source);
  if (title) title.textContent = state.document.title;
  if (meta) meta.textContent = state.document.pageLabel;
}

function documentTypeLabel(source = '') {
  if (source.includes('PDF')) return 'PDF';
  if (source.includes('Word')) return 'DOC';
  if (source.includes('Excel')) return 'XLS';
  return 'TXT';
}

function runIntroAnimation() {
  const splash = $('#introSplash');
  if (!splash) return;
  let hasSeenIntro = false;
  try { hasSeenIntro = sessionStorage.getItem('haitang-cinema-intro-v2-seen') === '1'; } catch (_) {}
  if (hasSeenIntro) {
    splash.remove();
    return;
  }
  let closed = false;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  splash.classList.toggle('is-reduced-motion', Boolean(reducedMotion));
  const close = () => {
    if (closed) return;
    closed = true;
    try { sessionStorage.setItem('haitang-cinema-intro-v2-seen', '1'); } catch (_) {}
    splash.classList.add('is-leaving');
    window.setTimeout(() => splash.remove(), reducedMotion ? 20 : 700);
  };
  const timer = window.setTimeout(close, reducedMotion ? 1500 : 5200);
  $('#skipIntro')?.addEventListener('click', () => {
    window.clearTimeout(timer);
    close();
  });
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    window.clearTimeout(timer);
    close();
  }, { once: true });
}

function syncNoteTabs() {
  $$('.notes-tab').forEach(tab => {
    const active = tab.dataset.tab === state.activeTab;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
}

function showToast(message) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

let remoteReady = false;
let remoteSyncTimer = 0;
let searchRequestId = 0;
let pdfModulePromise = null;
let mediaRecorder = null;
let mediaStream = null;
let recordedChunks = [];
let recordingTimer = 0;
let recordingStartedAt = 0;

function setSyncStatus(label, online = false) {
  const status = $('#syncStatus');
  if (!status) return;
  status.textContent = label;
  status.classList.toggle('is-online', online);
}

function remoteSnapshot() {
  return { document: state.document, notes: state.notes, aiEnabled: state.aiEnabled };
}

function syncToggleState() {
  const toggle = $('#syncToggle');
  if (!toggle) return;
  toggle.checked = state.syncEnabled;
  toggle.setAttribute('aria-checked', String(state.syncEnabled));
}

async function syncRemoteSnapshot() {
  if (!remoteReady) return;
  try {
    const response = await fetch('/api/snapshot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(remoteSnapshot()) });
    if (!response.ok) throw new Error('snapshot sync failed');
    setSyncStatus('SQLite · 已同步', true);
    await refreshDocuments();
  } catch (_) {
    remoteReady = false;
    setSyncStatus('本地草稿 · 待同步');
  }
}

async function refreshDocuments() {
  if (!remoteReady) return;
  try {
    const response = await fetch('/api/documents', { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('documents unavailable');
    const payload = await response.json();
    state.documents = Array.isArray(payload.documents) ? payload.documents : [];
    syncDocumentRow();
  } catch (_) {
    state.documents = state.documents.length ? state.documents : [{ ...state.document, noteCount: 0 }];
  }
}

function scheduleRemoteSync() {
  if (!state.syncEnabled) {
    setSyncStatus('本地草稿 · 仅本地');
    return;
  }
  if (!remoteReady) return;
  clearTimeout(remoteSyncTimer);
  setSyncStatus('SQLite · 保存中', true);
  remoteSyncTimer = window.setTimeout(syncRemoteSnapshot, 180);
}

async function hydrateRemote() {
  if (!state.syncEnabled) {
    setSyncStatus('本地草稿 · 仅本地');
    return;
  }
  try {
    const response = await fetch('/api/bootstrap', { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('backend unavailable');
    const payload = await response.json();
    if (payload.document) state.document = normalizeDocument(payload.document, state.document);
    if (payload.notes) {
      state.notes = {
        unprocessed: normalizeNoteList(payload.notes.unprocessed, 'unprocessed', state.notes.unprocessed),
        judgement: normalizeNoteList(payload.notes.judgement, 'judgement', state.notes.judgement),
        questions: normalizeNoteList(payload.notes.questions, 'questions', state.notes.questions)
      };
    }
    remoteReady = true;
    setSyncStatus('SQLite · 已连接', true);
    await refreshDocuments();
    persist();
    switchView(state.activeView);
  } catch (_) {
    setSyncStatus('本地草稿 · 离线可用');
  }
}

async function enableRemoteSync() {
  try {
    const response = await fetch('/api/health', { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('backend unavailable');
    remoteReady = true;
    setSyncStatus('SQLite · 保存中', true);
    await syncRemoteSnapshot();
    showToast('SQLite 同步已开启，当前本地草稿已保存');
  } catch (_) {
    remoteReady = false;
    setSyncStatus('本地草稿 · SQLite 不可用');
    showToast('SQLite 暂时不可用，仍会保留本地草稿');
  }
}

function setSyncMode(enabled) {
  state.syncEnabled = Boolean(enabled);
  syncToggleState();
  if (!state.syncEnabled) {
    clearTimeout(remoteSyncTimer);
    remoteReady = false;
    persist();
    showToast('已切换为仅本地草稿，数据不会写入 SQLite');
    return;
  }
  persist();
  enableRemoteSync();
}

function persist() {
  try {
    localStorage.setItem('haitang-prototype-state', JSON.stringify({ version: 1, aiEnabled: state.aiEnabled, syncEnabled: state.syncEnabled, document: state.document, notes: state.notes }));
  } catch (_) {
    showToast('本地存储暂时不可用，请先导出一份数据副本');
  }
  scheduleRemoteSync();
}

function hydrate() {
  try {
    const saved = JSON.parse(localStorage.getItem('haitang-prototype-state'));
    if (saved?.notes && typeof saved.notes === 'object') {
      state.notes = {
        unprocessed: normalizeNoteList(saved.notes.unprocessed, 'unprocessed', state.notes.unprocessed),
        judgement: normalizeNoteList(saved.notes.judgement, 'judgement', state.notes.judgement),
        questions: normalizeNoteList(saved.notes.questions, 'questions', state.notes.questions)
      };
    }
    if (typeof saved?.aiEnabled === 'boolean') state.aiEnabled = saved.aiEnabled;
    if (typeof saved?.syncEnabled === 'boolean') state.syncEnabled = saved.syncEnabled;
    if (saved?.document) state.document = normalizeDocument(saved.document);
    state.notes.judgement = normalizeNoteList(state.notes.judgement, 'judgement', []);
  } catch (_) {
    // A fresh local profile is the expected fallback.
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function applyDocumentState() {
  $$('.document-copy strong').forEach(element => { element.textContent = state.document.title; });
  $$('.reader-title-group h1').forEach(element => { element.textContent = state.document.title; });
  $$('.doc-eyebrow').forEach(element => { if (element.closest('.reader-title-group')) element.textContent = state.document.source; });
  $$('.doc-meta span:first-child').forEach(element => { element.textContent = state.document.pageLabel; });
  syncDocumentRow();
  const paper = $('#paper');
  if (paper && state.document.bodyText) paper.innerHTML = renderImportedPaper(state.document);
}

function renderImportedPaper(documentValue) {
  const blocks = documentValue.bodyText.split(/\r?\n\s*\r?\n/).map(block => block.trim()).filter(Boolean);
  const paragraphs = (blocks.length ? blocks : [documentValue.bodyText]).map(block => `<p>${escapeHTML(block).replace(/\r?\n/g, '<br />')}</p>`).join('');
  return `<div class="paper-kicker">文本导入 · ${escapeHTML(documentValue.source)}</div><h2>${escapeHTML(documentValue.title)}</h2><p class="lead">这是一份由你导入的文本。先保留阅读中的不顺畅，再决定哪些地方值得形成判断。</p>${paragraphs}<div class="page-note"><span class="page-note-line"></span><span>海棠 Not · 本地文本</span></div><div class="page-number">TXT</div>`;
}

function renderNotes() {
  const notesScroll = $('#notesScroll');
  if ($('#unprocessedCount')) $('#unprocessedCount').textContent = state.notes.unprocessed.length;
  if ($('#judgementCount')) $('#judgementCount').textContent = state.notes.judgement.length;
  if ($('#questionCount')) $('#questionCount').textContent = state.notes.questions.length;
  if ($('#uncertaintyCount')) $('#uncertaintyCount').textContent = state.notes.judgement.filter(note => note.status !== 'settled').length;
  if (!notesScroll) return;
  const notes = state.notes[state.activeTab] || [];

  if (!notes.length) {
    notesScroll.innerHTML = `<div class="empty-state"><div class="empty-icon">○</div><strong>这里还没有${state.activeTab === 'judgement' ? '判断笔记' : '追问卡片'}</strong><span>${state.activeTab === 'judgement' ? '把你的判断写下来，它会保留完整的形成过程。' : '开启辅助后，向 AI 请求一组可以带回文本的问题。'}</span></div>`;
    return;
  }

  notesScroll.innerHTML = notes.map(note => {
    const noteId = escapeHTML(note.id);
    const typeLabel = note.type === 'unprocessed' ? '已标记 · 未消化' : note.type === 'judgement' ? '我的判断' : 'AI 追问候选';
    const actionMarkup = note.type === 'unprocessed'
      ? `<div class="card-actions"><button class="text-button primary" data-action="judgement" data-id="${noteId}" type="button">写成判断</button><button class="text-button" data-action="questions" data-id="${noteId}" type="button">追问提示</button></div>`
      : note.type === 'judgement'
        ? `<div class="judgement-card-actions"><span class="uncertainty-chip ${note.status === 'settled' ? 'settled' : ''}">${note.status === 'settled' ? '已核对' : '悬而未决'}</span><button class="evolution-link" data-action="evolution" data-id="${noteId}" type="button">⌁ 查看演化</button><button class="text-button" data-action="toggle-status" data-id="${noteId}" type="button">${note.status === 'settled' ? '重新打开' : '标为已核对'}</button></div>`
        : `<div class="card-actions"><button class="text-button" data-action="review-question" data-id="${noteId}" type="button">带回阅读</button></div>`;
    return `<article class="note-card ${note.type}" data-note-id="${noteId}">
      <div class="note-card-head"><span class="card-type"><span class="type-dot"></span>${typeLabel}</span><span class="card-time">${escapeHTML(note.time)}</span></div>
      ${note.quote ? `<p class="note-quote">${escapeHTML(note.quote)}</p>` : ''}
      <p class="note-content">${escapeHTML(note.content)}</p>
      ${actionMarkup}
      <div class="card-actions"><button class="text-button" data-action="copy-citation" data-id="${noteId}" type="button">复制引用</button></div>
    </article>`;
  }).join('');

  $$('.text-button, .evolution-link', notesScroll).forEach(button => button.addEventListener('click', handleNoteAction));
}

function handleNoteAction(event) {
  const button = event.currentTarget;
  const action = button.dataset.action;
  const id = button.dataset.id;
  if (action === 'judgement') openJudgementComposer(id);
  if (action === 'questions') requestQuestions(id);
  if (action === 'evolution') openEvolution(id);
  if (action === 'toggle-status') toggleJudgementStatus(id);
  if (action === 'copy-citation') copyCitation(id);
  if (action === 'review-question') {
    showToast('已把这条追问带回到阅读页');
    switchView('reader');
  }
}

function openJudgementComposer(sourceId = '') {
  const source = state.notes.unprocessed.find(note => note.id === sourceId) || state.notes.unprocessed[0];
  $('#judgementModal').dataset.sourceId = source?.id || '';
  $('#judgementInput').value = '';
  openModal('judgementModal');
  $('#judgementInput').focus();
}

function saveJudgement() {
  const sourceId = $('#judgementModal').dataset.sourceId;
  const source = state.notes.unprocessed.find(note => note.id === sourceId);
  const trimmed = $('#judgementInput').value.trim();
  if (!trimmed) return showToast('先写下一点你的判断，再保存');
  state.notes.judgement.unshift({ id: `j-${Date.now()}`, type: 'judgement', createdBy: 'user', time: '刚刚', quote: source?.quote || '来自阅读中的一处停留', content: trimmed, evolution: true, status: 'open' });
  if (source) state.notes.unprocessed = state.notes.unprocessed.filter(note => note.id !== source.id);
  persist();
  closeModal('judgementModal');
  state.activeTab = 'judgement';
  syncNoteTabs();
  renderNotes();
  showToast('判断笔记已保存，原始高亮仍保留在记录里');
}

const questionSeeds = [
  '作者在这里的结论，依赖了前面哪一个假设？',
  '如果把这段论证反过来，什么情况下它仍然成立？',
  '这条内容和你已有的判断之间，是支持、冲突，还是暂时无法判断？'
];

function requestQuestions(sourceId = '') {
  if (!state.aiEnabled) {
    showToast('辅助功能处于关闭状态。打开顶部“辅助”后，才会生成追问候选');
    return;
  }
  const source = state.notes.unprocessed.find(note => note.id === sourceId) || state.notes.unprocessed[0];
  $('#questionList').innerHTML = questionSeeds.map((question, index) => `<label class="question-option"><input type="checkbox" checked value="${index}" /><span>${escapeHTML(question)}</span></label>`).join('');
  $('#questionModal').dataset.sourceId = source?.id || '';
  openModal('questionModal');
}

function saveQuestions() {
  const sourceId = $('#questionModal').dataset.sourceId;
  const selected = $$('.question-option input:checked').map(input => questionSeeds[Number(input.value)]);
  if (!selected.length) return showToast('至少选择一个追问候选再保存');
  selected.forEach((content, index) => state.notes.questions.unshift({ id: `q-${Date.now()}-${index}`, type: 'question', time: '刚刚', content }));
  persist();
  closeModal('questionModal');
  state.activeTab = 'questions';
  syncNoteTabs();
  renderNotes();
  showToast(`${selected.length} 个追问候选已放入卡片`);
}

function openEvolution(id) {
  const note = state.notes.judgement.find(item => item.id === id);
  if (!note) return;
  $('#evolutionContent').innerHTML = `<div class="evolution-timeline">
    <div class="evolution-entry"><span class="evolution-node"></span><div class="evolution-copy"><span class="evolution-date">第一次停留 · 昨天 20:17</span><strong>原始高亮</strong><p>“${escapeHTML(note.quote || '一段被标记的文字')}”</p></div></div>
    <div class="evolution-entry"><span class="evolution-node"></span><div class="evolution-copy"><span class="evolution-date">第二次回看 · 昨天 21:08</span><strong>写下旁注</strong><p>“我先把这个不确定性留在这里，等读完后面的论证。”</p></div></div>
    <div class="evolution-entry"><span class="evolution-node"></span><div class="evolution-copy"><span class="evolution-date">形成判断 · ${escapeHTML(note.time)}</span><strong>我的判断</strong><p>${escapeHTML(note.content)}</p></div></div>
  </div>`;
  openModal('evolutionModal');
}

function openModal(id) { const modal = $(`#${id}`); if (!modal) return; modal.classList.remove('hidden'); modal.setAttribute('aria-hidden', 'false'); }
function closeModal(id) { const modal = $(`#${id}`); if (!modal) return; modal.classList.add('hidden'); modal.setAttribute('aria-hidden', 'true'); }

function renderStartView() {
  return `<section class="start-view draft-paper-view" aria-label="海棠 Not 空白草稿纸">
    <div class="draft-floating-toolbar" role="toolbar" aria-label="草稿纸工具栏">
      <div class="draft-toolbar-brand"><span class="draft-toolbar-mark">海</span><strong>海棠 Not</strong><small>草稿纸</small></div>
      <div class="draft-toolbar-actions"><div class="draft-paper-zoom" aria-label="纸张缩放"><button class="toolbar-button" type="button" data-draft-zoom="out" aria-label="缩小纸张">−</button><span id="draftZoomLabel">100%</span><button class="toolbar-button" type="button" data-draft-zoom="in" aria-label="放大纸张">＋</button><button class="toolbar-button quiet" type="button" data-draft-zoom="reset">复位</button></div><button class="toolbar-button" type="button" data-start-action="reader">打开阅读</button><button class="toolbar-button primary" type="button" data-start-action="document">添加文档</button></div>
    </div>
    <div class="draft-sheet-viewport"><article class="draft-sheet" id="draftSheet" aria-label="空白草稿纸"></article></div>
    <div class="recording-bar" role="toolbar" aria-label="本地录音工具栏"><div class="recording-copy"><span class="recording-dot" id="recordingDot"></span><div><strong id="recordingStatus">录音停在这里</strong><small>录音只保存在当前设备，结束后可下载为音频文件</small></div></div><button class="recording-button" id="recordButton" type="button">开始录音</button></div>
  </section>`;
}

function switchView(view) {
  if (['thread', 'review', 'uncertainty'].includes(view)) {
    state.readerPanel = view;
    view = 'reader';
  }
  state.activeView = view;
  syncNavigation(view);
  syncTopbar(view);
  const stage = $('.workspace');
  if (view === 'start') {
    stage.innerHTML = renderStartView();
    $$('[data-start-action]', stage).forEach(button => button.addEventListener('click', () => {
      const action = button.dataset.startAction;
      if (action === 'reader') switchView('reader');
      if (action === 'uncertainty') switchView('uncertainty');
      if (action === 'document') $('#documentInput')?.click();
      if (action === 'judgement') {
        switchView('reader');
        openJudgementComposer();
      }
    }));
    $$('[data-draft-zoom]', stage).forEach(button => button.addEventListener('click', () => {
      const action = button.dataset.draftZoom;
      if (action === 'reset') state.zoom = 100;
      else setZoom(action === 'in' ? 10 : -10);
      applyZoom();
    }));
    applyZoom();
    return;
  }
  if (view === 'reader') {
    stage.innerHTML = document.querySelector('template[data-reader-template]')?.innerHTML || readerWorkspaceMarkup;
    bindReaderWorkspace();
    applyDocumentState();
    return;
  }
  const notesRail = `<aside class="notes-rail" aria-label="笔记面板"><div class="notes-header"><div><div class="notes-eyebrow">这份文档</div><h2>${view === 'thread' ? '笔记脉络' : '慢回顾'}</h2></div><button class="icon-button" id="noteMenu" type="button" aria-label="笔记选项">···</button></div><div class="notes-scroll" style="padding-top: 22px"><div class="empty-state" style="min-height: 400px"><div class="empty-icon">${view === 'thread' ? '◎' : '◷'}</div><strong>${view === 'thread' ? '先看见，再决定是否连接' : '回顾会慢慢把重要的地方带回来'}</strong><span>${view === 'thread' ? '脉络里的每一条连接都由你确认，未归类的高亮会一直可见。' : '海棠 Not 会根据你反复停留过的判断，安排下一次温和的回看。'}</span></div></div></aside>`;
  if (view === 'thread') stage.innerHTML = `<section class="thread-view"><div class="view-heading"><div><div class="doc-eyebrow">原始序列 · 人的判断</div><h1>笔记脉络</h1><p>未归类不是缺陷，它是认知此刻的真实状态。</p></div><div class="thread-toolbar"><button class="pill-button active" type="button">全部</button><button class="pill-button" type="button">只看判断</button></div></div><div class="graph-layout"><div class="graph-card"><div class="graph-card-header"><strong>这份文档的判断地图</strong><span>2 个判断 · 1 个张力候选</span></div><div class="graph-canvas">${graphMarkup}</div></div><div class="unclassified-card"><h3>未归类的标记</h3><p>保留它们的原始位置，等你准备好再决定。</p><div class="unclassified-item"><p>“每一条新高亮都会先停留在已标记、未消化的状态。”</p><button type="button" data-jump-reader>回到原文 →</button></div><div class="unclassified-item"><p>“问题会停留在卡片上，答案仍需要自己写出来。”</p><button type="button" data-jump-reader>回到原文 →</button></div></div></div></section>${notesRail}`;
  else if (view === 'uncertainty') {
    stage.innerHTML = `${renderUncertaintyView()}${notesRail.replace('<h2>慢回顾</h2>', '<h2>判断温度</h2>')}`;
    $$('[data-uncertainty-action]', stage).forEach(button => button.addEventListener('click', () => {
      if (button.dataset.uncertaintyAction === 'evolution') openEvolution(button.dataset.id);
      if (button.dataset.uncertaintyAction === 'settle') toggleJudgementStatus(button.dataset.id);
    }));
  } else stage.innerHTML = `<section class="review-view"><div class="view-heading"><div><div class="doc-eyebrow">间隔回看 · 只带回重要的地方</div><h1>慢回顾</h1><p>你曾经认真停留过的地方，值得再次被看见。</p></div><button class="pill-button active" type="button">今天的 3 条</button></div><div class="review-grid"><article class="review-card"><div class="review-label">来自 2 天前</div><h3>我需要把“不顺畅”保留下来</h3><p>上次你在这条判断上停留了 4 分 12 秒。现在还认同吗？</p><button class="review-action" type="button" data-jump-reader>重新阅读</button></article><article class="review-card olive"><div class="review-label">来自 5 天前</div><h3>问题卡片的价值不在答案</h3><p>看看这条判断和今天的阅读之间，是否出现了新的关系。</p><button class="review-action" type="button" data-jump-reader>带回阅读</button></article><article class="review-card"><div class="review-label">来自 12 天前</div><h3>这条结论依赖了哪个假设？</h3><p>你曾把它加入追问卡片，但还没有写下自己的回答。</p><button class="review-action" type="button" data-jump-reader>继续思考</button></article></div></section>${notesRail}`;
  $$('[data-jump-reader]', stage).forEach(button => button.addEventListener('click', () => switchView('reader')));
}

const graphMarkup = `<svg viewBox="0 0 650 365" role="img" aria-label="笔记关系图"><line class="graph-edge" x1="145" y1="95" x2="326" y2="172"/><line class="graph-edge tension" x1="326" y1="172" x2="500" y2="106"/><line class="graph-edge" x1="326" y1="172" x2="458" y2="280"/><line class="graph-edge" x1="145" y1="95" x2="196" y2="280"/><g class="graph-node" transform="translate(145 95)"><circle r="42" fill="#fff8dc" stroke="#e3bd5b"/><text class="node-label" text-anchor="middle" y="-3">未消化</text><text text-anchor="middle" y="13">高亮 · 01</text></g><g class="graph-node" transform="translate(326 172)"><circle r="52" fill="#fff1f4" stroke="#d77889"/><text class="node-label" text-anchor="middle" y="-3">我的判断</text><text text-anchor="middle" y="13">保留不顺畅</text></g><g class="graph-node" transform="translate(500 106)"><circle r="45" fill="#f1f0fb" stroke="#aaa7d9"/><text class="node-label" text-anchor="middle" y="-3">追问</text><text text-anchor="middle" y="13">依赖哪一假设？</text></g><g class="graph-node" transform="translate(458 280)"><circle r="45" fill="#fff1f4" stroke="#d77889"/><text class="node-label" text-anchor="middle" y="-3">我的判断</text><text text-anchor="middle" y="13">问题不是答案</text></g><g class="graph-node" transform="translate(196 280)"><circle r="37" fill="#f7f8fa" stroke="#cfd5dc"/><text class="node-label" text-anchor="middle" y="-3">未归类</text><text text-anchor="middle" y="13">高亮 · 02</text></g><text x="399" y="128" fill="#bf6675" font-size="10">张力候选</text></svg>`;

const readerWorkspaceMarkup = `<section class="reader-column" aria-label="文档阅读区"><div class="reader-toolbar"><div class="reader-title-group"><div class="doc-eyebrow">研究札记 · 2026.12.30</div><h1>AI时代的判断力</h1><div class="doc-meta"><span>第 3 页，共 8 页</span><span class="dot-divider">·</span><span>上次阅读 14 分钟前</span></div></div><div class="reader-controls"><button class="toolbar-button quiet" id="backToDraft" type="button">草稿</button><button class="toolbar-button" id="zoomOut" type="button">−</button><span id="zoomLabel">100%</span><button class="toolbar-button" id="zoomIn" type="button">＋</button><span class="toolbar-divider"></span><button class="toolbar-button quiet" id="focusMode" type="button">专注</button><div class="reader-panel-switcher" role="tablist" aria-label="阅读工作区"><button class="toolbar-button panel-tab active" data-reader-panel="notes" type="button" role="tab">笔记</button><button class="toolbar-button panel-tab" data-reader-panel="thread" type="button" role="tab">脉络</button><button class="toolbar-button panel-tab" data-reader-panel="review" type="button" role="tab">回顾</button><button class="toolbar-button panel-tab" data-reader-panel="uncertainty" type="button" role="tab">悬而未决</button></div></div></div><div class="reader-canvas" id="readerCanvas"><div class="paper" id="paper"><div class="paper-kicker">第二章　把答案放远一点</div><h2>真正稀缺的不是笔记，而是判断的痕迹</h2><p class="lead">AI 正在把总结、分类和问答变成默认动作。于是，工具越来越擅长替我们整理已经知道的东西，却很少为那些还没有想清楚的地方留下空间。</p><p>判断力的形成，往往发生在不顺畅的地方。读到一段论证时停下来，怀疑一个前提；把两条看似无关的批注放在一起，发现它们之间有张力；决定一条高亮并不值得保留。这些动作很慢，却是知识真正变成自己的时刻。</p><div class="pull-quote"><span class="quote-mark">“</span><span>如果把 AI 关掉之后，你仍然愿意打开它，这才是一个笔记工具的长期价值。</span></div><p>因此，海棠 Not 不把高亮直接变成摘要，也不替用户完成判断。每一条新高亮都会先停留在<span class="text-highlight" data-highlight="h1">“已标记，未消化”</span>的状态。用户可以在下一次阅读时把它拉入笔记空间，写下它为什么值得留下。</p><p>AI 可以帮助我们提出更好的问题。它可以提醒：这个结论依赖了哪一个假设？它和你在前一页写下的判断之间，是支持还是张力？问题会停留在卡片上，答案仍然需要由人自己慢慢写出来。</p><div class="page-note"><span class="page-note-line"></span><span>海棠阅读样章 · 试用文档</span></div><div class="page-number">03</div></div></div><div class="reader-hint"><span class="hint-dot"></span> 选中一段文字后，可以保留高亮或写下判断</div></section><aside class="notes-rail" aria-label="阅读工作区面板"><div class="notes-header"><div><div class="notes-eyebrow">这份文档</div><h2 id="readerPanelTitle">笔记空间</h2></div><button class="icon-button" id="noteMenu" type="button" aria-label="笔记选项">···</button></div><div id="readerPanelContent"></div></aside>`;

function renderNotesPanel() {
  return `<div class="notes-tabs" role="tablist"><button class="notes-tab active" data-tab="unprocessed" type="button" role="tab" aria-selected="true">未消化 <span id="unprocessedCount">${state.notes.unprocessed.length}</span></button><button class="notes-tab" data-tab="judgement" type="button" role="tab" aria-selected="false">判断笔记 <span id="judgementCount">${state.notes.judgement.length}</span></button><button class="notes-tab" data-tab="questions" type="button" role="tab" aria-selected="false">追问 <span id="questionCount">${state.notes.questions.length}</span></button></div><div class="notes-scroll" id="notesScroll"></div><div class="notes-footer"><button class="new-judgement" id="newJudgement" type="button"><span>＋</span> 写一条判断笔记</button><div class="notes-footnote"><span class="ink-dot"></span> 判断笔记只能由你写下</div></div>`;
}

function renderThreadPanel() {
  return `<div class="embedded-panel thread-panel"><div class="embedded-panel-kicker">原始序列 · 人的判断</div><h3>笔记脉络</h3><p>未归类不是缺陷，它是认知此刻的真实状态。</p><div class="embedded-graph">${graphMarkup}</div><div class="embedded-panel-note">每一条连接都由你确认，未消化的高亮会一直保留。</div></div>`;
}

function renderReviewPanel() {
  return `<div class="embedded-panel review-panel"><div class="embedded-panel-kicker">间隔回看 · 只带回重要的地方</div><h3>慢回顾</h3><p>你曾经认真停留过的地方，值得再次被看见。</p><div class="embedded-review-list"><article><small>来自 2 天前</small><strong>我需要把“不顺畅”保留下来</strong><span>上次你在这条判断上停留了 4 分 12 秒。现在还认同吗？</span><button class="pill-button" type="button" data-jump-reader>重新阅读</button></article><article><small>来自 5 天前</small><strong>问题卡片的价值不在答案</strong><span>看看这条判断和今天的阅读之间，是否出现了新的关系。</span><button class="pill-button" type="button" data-jump-reader>带回阅读</button></article></div></div>`;
}

function renderUncertaintyPanel() {
  const notes = state.notes.judgement.filter(note => note.status !== 'settled');
  const cards = notes.length ? notes.map(note => `<article class="embedded-uncertainty-card"><span class="uncertainty-chip">悬而未决</span><small>${escapeHTML(note.time)}</small><p>“${escapeHTML(note.quote || '来自阅读中的一处停留')}”</p><strong>${escapeHTML(note.content)}</strong><div><button class="pill-button" type="button" data-uncertainty-action="evolution" data-id="${escapeHTML(note.id)}">查看演化</button><button class="pill-button settle" type="button" data-uncertainty-action="settle" data-id="${escapeHTML(note.id)}">标为已核对</button></div></article>`).join('') : '<div class="embedded-empty"><div class="empty-icon">◌</div><strong>现在没有需要急着回答的事</strong><span>新的判断会先停留在这里。</span></div>';
  return `<div class="embedded-panel uncertainty-panel"><div class="embedded-panel-kicker">给“我不知道”留一块地方</div><h3>悬而未决</h3><p>它们不需要马上变成结论，可以在下一次阅读中重新打开。</p><div class="embedded-uncertainty-list">${cards}</div></div>`;
}

function syncReaderPanelTabs() {
  $$('.panel-tab').forEach(tab => {
    const active = tab.dataset.readerPanel === state.readerPanel;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
}

function renderReaderPanel(panel = state.readerPanel) {
  const content = $('#readerPanelContent');
  if (!content) return;
  state.readerPanel = ['notes', 'thread', 'review', 'uncertainty'].includes(panel) ? panel : 'notes';
  const title = $('#readerPanelTitle');
  if (title) title.textContent = state.readerPanel === 'notes' ? '笔记空间' : state.readerPanel === 'thread' ? '笔记脉络' : state.readerPanel === 'review' ? '慢回顾' : '悬而未决';
  content.innerHTML = state.readerPanel === 'notes' ? renderNotesPanel() : state.readerPanel === 'thread' ? renderThreadPanel() : state.readerPanel === 'review' ? renderReviewPanel() : renderUncertaintyPanel();
  syncReaderPanelTabs();
  if (state.readerPanel === 'notes') {
    $$('.notes-tab', content).forEach(tab => tab.addEventListener('click', () => {
      state.activeTab = tab.dataset.tab;
      syncNoteTabs();
      renderNotes();
    }));
    $('#newJudgement')?.addEventListener('click', () => openJudgementComposer());
    syncNoteTabs();
    renderNotes();
  }
  $$('[data-uncertainty-action]', content).forEach(button => button.addEventListener('click', () => {
    if (button.dataset.uncertaintyAction === 'evolution') openEvolution(button.dataset.id);
    if (button.dataset.uncertaintyAction === 'settle') { toggleJudgementStatus(button.dataset.id); renderReaderPanel('uncertainty'); }
  }));
  $$('[data-jump-reader]', content).forEach(button => button.addEventListener('click', () => renderReaderPanel('notes')));
}

function bindReaderWorkspace() {
  $$('.text-highlight').forEach(highlight => highlight.addEventListener('click', () => {
    state.selectedHighlight = highlight.dataset.highlight;
    showToast('已选中这条高亮。你可以在右侧把它写成判断或请求追问');
  }));
  $('#zoomIn')?.addEventListener('click', () => setZoom(10));
  $('#zoomOut')?.addEventListener('click', () => setZoom(-10));
  $('#backToDraft')?.addEventListener('click', () => switchView('start'));
  $('#focusMode')?.addEventListener('click', toggleFocusMode);
  $$('.panel-tab').forEach(tab => tab.addEventListener('click', () => renderReaderPanel(tab.dataset.readerPanel)));
  applyZoom();
  applyDocumentState();
  renderReaderPanel(state.readerPanel);
}

function setZoom(delta) {
  state.zoom = delta === 0 ? 100 : Math.min(160, Math.max(60, state.zoom + delta));
  applyZoom();
}

function applyZoom() {
  $$('[data-zoom-target]').forEach(target => { target.style.transform = `scale(${state.zoom / 100})`; });
  const zoom = `scale(${state.zoom / 100})`;
  if ($('#paper')) $('#paper').style.transform = zoom;
  if ($('#draftSheet')) $('#draftSheet').style.transform = zoom;
  $$('#zoomLabel, #draftZoomLabel').forEach(label => { label.textContent = `${state.zoom}%`; });
}

function toggleFocusMode() {
  document.body.classList.toggle('focus-mode');
  showToast(document.body.classList.contains('focus-mode') ? '已进入专注模式，再按一次可恢复侧栏' : '已退出专注模式');
}

function updateRecordingUI() {
  const button = $('#recordButton');
  const status = $('#recordingStatus');
  const dot = $('#recordingDot');
  if (!button || !status || !dot) return;
  button.textContent = state.recording ? '停止并下载' : '开始录音';
  status.textContent = state.recording ? `正在录音 · ${Math.floor((Date.now() - recordingStartedAt) / 1000)} 秒` : '录音停在这里';
  dot.classList.toggle('is-recording', state.recording);
}

function finishRecording() {
  if (!mediaRecorder) return;
  const recorder = mediaRecorder;
  recorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: recorder.mimeType || 'audio/webm' });
    if (blob.size) {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `海棠-Not-录音-${new Date().toISOString().slice(0, 10)}.webm`;
      link.hidden = true;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      showToast('录音已下载到当前设备');
    }
    mediaStream?.getTracks().forEach(track => track.stop());
    mediaStream = null;
    mediaRecorder = null;
    recordedChunks = [];
    state.recording = false;
    clearInterval(recordingTimer);
    updateRecordingUI();
  };
  recorder.stop();
}

async function toggleRecording() {
  const nativeRecorder = window.HaitangNative;
  if (nativeRecorder?.startRecording && nativeRecorder?.stopRecording) {
    if (state.recording) {
      const saved = nativeRecorder.stopRecording();
      state.recording = false;
      clearInterval(recordingTimer);
      recordingTimer = 0;
      updateRecordingUI();
      showToast(saved ? '录音已保存到下载文件夹' : '录音结束失败');
      return;
    }
    const started = nativeRecorder.startRecording();
    if (!started) return showToast('无法访问麦克风，请检查系统权限');
    state.recording = true;
    recordingStartedAt = Date.now();
    updateRecordingUI();
    recordingTimer = window.setInterval(updateRecordingUI, 1000);
    return;
  }
  if (state.recording && mediaRecorder) {
    finishRecording();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return showToast('当前浏览器不支持本地录音');
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(mediaStream);
    mediaRecorder.ondataavailable = event => { if (event.data.size) recordedChunks.push(event.data); };
    mediaRecorder.start();
    state.recording = true;
    recordingStartedAt = Date.now();
    updateRecordingUI();
    recordingTimer = window.setInterval(updateRecordingUI, 1000);
  } catch (_) {
    mediaStream?.getTracks().forEach(track => track.stop());
    mediaStream = null;
    showToast('无法访问麦克风，请检查浏览器权限');
  }
}

function exportLocalData() {
  const payload = {
    app: '海棠 Not',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    aiEnabled: state.aiEnabled,
    syncEnabled: state.syncEnabled,
    document: state.document,
    notes: state.notes
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `海棠-Not-本地判断-${new Date().toISOString().slice(0, 10)}.json`;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  showToast('本地判断数据已导出');
}

function exportMarkdown() {
  const documentTitle = state.document.title || '未命名文档';
  const lines = [
    `# ${documentTitle}`,
    '',
    `> 来源：${state.document.source || '本地文本'}`,
    `> 页面：${state.document.pageLabel || '未标注'}`,
    '',
    '## 正文',
    '',
    state.document.bodyText || '当前文档没有保存正文。',
    '',
    '## 未消化高亮',
    '',
    ...(state.notes.unprocessed.length ? state.notes.unprocessed.flatMap(note => [`> ${note.quote || note.content}`, '', note.content, '']) : ['暂无未消化高亮', '']),
    '## 判断笔记',
    '',
    ...(state.notes.judgement.length ? state.notes.judgement.flatMap(note => [`### ${note.status === 'settled' ? '已核对' : '悬而未决'} · ${note.time}`, '', `> ${note.quote || '来自阅读中的一处停留'}`, '', note.content, '']) : ['暂无判断笔记', '']),
    '## 追问候选',
    '',
    ...(state.notes.questions.length ? state.notes.questions.flatMap(note => [`- ${note.content}`]) : ['暂无追问候选']),
    '',
    `<!-- exported by 海棠 Not · ${new Date().toISOString()} -->`
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `海棠-Not-${documentTitle.replace(/[\\/:*?"<>|]/g, '-')}.md`;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  showToast('Markdown 判断档案已导出');
}

async function copyCitation(id) {
  const note = Object.values(state.notes).flat().find(item => item.id === id);
  if (!note) return;
  const contentLabel = note.type === 'judgement' ? '判断' : note.type === 'question' ? '追问' : '记录';
  const citation = [
    `《${state.document.title}》`,
    `${state.document.source} · ${state.document.pageLabel}`,
    note.quote ? `原文：${note.quote}` : '',
    note.content ? `${contentLabel}：${note.content}` : ''
  ].filter(Boolean).join('\n');
  try {
    await navigator.clipboard.writeText(citation);
    showToast('引用和判断已复制');
  } catch (_) {
    showToast('浏览器暂时无法访问剪贴板，请手动复制卡片内容');
  }
}

async function importLocalData(file) {
  if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    if (!imported || typeof imported !== 'object' || !imported.notes || typeof imported.notes !== 'object') throw new Error('invalid backup');
    if (!['unprocessed', 'judgement', 'questions'].some(key => Array.isArray(imported.notes[key]))) throw new Error('invalid backup');
    state.notes = {
      unprocessed: normalizeNoteList(imported.notes.unprocessed, 'unprocessed'),
      judgement: normalizeNoteList(imported.notes.judgement, 'judgement'),
      questions: normalizeNoteList(imported.notes.questions, 'questions')
    };
    if (typeof imported.aiEnabled === 'boolean') state.aiEnabled = imported.aiEnabled;
    if (typeof imported.syncEnabled === 'boolean') state.syncEnabled = imported.syncEnabled;
    if (imported.document) state.document = normalizeDocument(imported.document);
    persist();
    closeModal('backupModal');
    state.activeTab = 'unprocessed';
    syncNoteTabs();
    const toggle = $('#aiToggle');
    toggle.classList.toggle('on', state.aiEnabled);
    toggle.setAttribute('aria-checked', String(state.aiEnabled));
    syncToggleState();
    applyDocumentState();
    renderNotes();
    showToast('本地判断数据已恢复');
  } catch (_) {
    showToast('这个文件不是海棠 Not 可识别的本地备份');
  }
}

function renderSearchResults(query = '') {
  const results = $('#searchResults');
  if (!results) return;
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    results.innerHTML = '<div class="empty-state compact-empty"><div class="empty-icon">⌕</div><strong>输入关键词开始搜索</strong><span>搜索当前工作区里的高亮、判断和追问。</span></div>';
    return;
  }
  const renderMatches = allNotes => {
    if (!allNotes.length) {
      results.innerHTML = '<div class="empty-state compact-empty"><div class="empty-icon">○</div><strong>没有找到匹配内容</strong><span>试试更短的关键词，或回到阅读页继续标记。</span></div>';
      return;
    }
    results.innerHTML = allNotes.slice(0, 12).map(note => `<button class="search-result" type="button" data-search-note="${escapeHTML(note.id)}"><div class="search-result-head"><span class="search-result-type">${note.type === 'judgement' ? '我的判断' : note.type === 'question' ? '追问候选' : '未消化高亮'}</span><span class="search-result-time">${escapeHTML(note.time || '')}</span></div><p>${escapeHTML(note.content || note.quote || '')}</p></button>`).join('');
    $$('.search-result', results).forEach(result => result.addEventListener('click', () => { closeModal('searchModal'); showToast('已定位到工作区笔记。阅读定位将在 PDF 接入后可用'); }));
  };
  const localMatches = () => Object.values(state.notes).flat().filter(note => `${note.content || ''} ${note.quote || ''}`.toLowerCase().includes(normalized));
  if (!remoteReady) {
    renderMatches(localMatches());
    return;
  }
  const requestId = ++searchRequestId;
  results.innerHTML = '<div class="empty-state compact-empty"><div class="empty-icon">⌕</div><strong>正在搜索工作区</strong><span>正在读取已同步的判断痕迹。</span></div>';
  fetch(`/api/search?q=${encodeURIComponent(query.trim())}`, { headers: { Accept: 'application/json' } })
    .then(response => response.ok ? response.json() : Promise.reject(new Error('search failed')))
    .then(payload => { if (requestId === searchRequestId) renderMatches(Array.isArray(payload.results) ? payload.results : []); })
    .catch(() => { if (requestId === searchRequestId) renderMatches(localMatches()); });
}

function renderDocumentPicker() {
  const list = $('#documentList');
  if (!list) return;
  const documents = state.documents.length ? state.documents : [{ ...state.document, noteCount: 0 }];
  const query = $('#documentSearch')?.value.trim().toLowerCase() || '';
  const filtered = documents.filter(document => `${document.title} ${document.source}`.toLowerCase().includes(query));
  if (!filtered.length) {
    list.innerHTML = '<div class="empty-state compact-empty"><div class="empty-icon">○</div><strong>没有匹配的文档</strong><span>换一个标题或来源关键词试试。</span></div>';
    return;
  }
  list.innerHTML = filtered.map(document => `<button class="document-option ${document.id === state.document.id ? 'active' : ''}" type="button" data-document-id="${escapeHTML(document.id)}"><span class="document-option-icon">${documentTypeLabel(document.source)}</span><span class="document-option-copy"><strong>${escapeHTML(document.title)}</strong><small>${escapeHTML(document.pageLabel || '未标注页数')} · 未消化 ${Number(document.unprocessedCount) || 0} · 判断 ${Number(document.judgementCount) || 0} · 追问 ${Number(document.questionCount) || 0}</small></span><span class="document-option-mark">${document.id === state.document.id ? '当前' : '打开'}</span></button>`).join('');
  $$('.document-option', list).forEach(button => button.addEventListener('click', () => selectDocument(button.dataset.documentId)));
}

async function openDocumentPicker() {
  openModal('documentModal');
  if ($('#documentSearch')) $('#documentSearch').value = '';
  renderDocumentPicker();
  if (remoteReady) {
    await refreshDocuments();
    renderDocumentPicker();
  }
}

async function selectDocument(documentId) {
  if (!documentId || documentId === state.document.id) {
    closeModal('documentModal');
    switchView('reader');
    return;
  }
  if (!remoteReady) return showToast('当前处于离线模式，连接 SQLite 后可以切换文档');
  try {
    const response = await fetch(`/api/documents/${encodeURIComponent(documentId)}`, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('document unavailable');
    const payload = await response.json();
    state.document = normalizeDocument(payload.document, state.document);
    state.notes = {
      unprocessed: normalizeNoteList(payload.notes?.unprocessed, 'unprocessed', []),
      judgement: normalizeNoteList(payload.notes?.judgement, 'judgement', []),
      questions: normalizeNoteList(payload.notes?.questions, 'questions', [])
    };
    state.activeTab = 'unprocessed';
    persist();
    closeModal('documentModal');
    switchView('reader');
    showToast(`已打开“${state.document.title}”`);
  } catch (_) {
    showToast('这份文档暂时无法打开');
  }
}

function fileKind(file) {
  const extension = file?.name?.split('.').pop()?.toLowerCase() || '';
  return supportedFileKinds.has(extension) ? extension : '';
}

function fileTitle(file) {
  return file.name.replace(/\.(txt|md|pdf|doc|docx|xls|xlsx)$/i, '') || '未命名文档';
}

async function extractPdfText(file) {
  pdfModulePromise ||= import(new URL('vendor/pdf.min.mjs', window.location.href).href);
  const pdfjs = await pdfModulePromise;
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', window.location.href).href;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(content.items.map(item => item.str || '').join(' ').replace(/\s+/g, ' ').trim());
  }
  const text = pages.filter(Boolean).join('\n\n');
  if (!text) throw new Error('PDF 没有可提取文字，可能是扫描件');
  return { text, pageLabel: `PDF · ${pdf.numPages} 页`, sourceLabel: '本地 PDF' };
}

async function extractWordText(file) {
  if (!window.mammoth) throw new Error('Word 解析器还没有加载完成，请刷新页面后重试');
  if (file.name.toLowerCase().endsWith('.doc')) throw new Error('旧版 .doc 暂不支持，请另存为 .docx 后导入');
  const result = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  const text = result.value.replace(/\r\n/g, '\n').trim();
  if (!text) throw new Error('Word 文档没有可读取的文字');
  return { text, pageLabel: 'Word · 文档', sourceLabel: '本地 Word' };
}

async function extractExcelText(file) {
  if (!window.XLSX) throw new Error('Excel 解析器还没有加载完成，请刷新页面后重试');
  const workbook = window.XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
  const blocks = workbook.SheetNames.map(sheetName => {
    const rows = window.XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, raw: false, defval: '' });
    const lines = rows.map(row => row.map(cell => String(cell)).join('\t')).join('\n').trim();
    return `【工作表：${sheetName}】\n${lines}`;
  }).filter(block => block.trim());
  const text = blocks.join('\n\n').trim();
  if (!text) throw new Error('Excel 文件没有可读取的单元格内容');
  return { text, pageLabel: `Excel · ${workbook.SheetNames.length} 个工作表`, sourceLabel: '本地 Excel' };
}

async function extractImportedFile(file) {
  const kind = fileKind(file);
  if (!kind) throw new Error('暂不支持这个文件类型，请选择 TXT、Markdown、PDF、Word 或 Excel 文件');
  if (kind === 'txt' || kind === 'md') {
    const text = (await file.text()).replace(/\r\n/g, '\n').trim();
    if (!text) throw new Error('这个文档没有可读取的文本');
    return { text, pageLabel: '文本导入', sourceLabel: '本地文本' };
  }
  if (kind === 'pdf') return extractPdfText(file);
  if (kind === 'doc' || kind === 'docx') return extractWordText(file);
  return extractExcelText(file);
}

async function importDocument(file) {
  if (!file) return;
  try {
    const extracted = await extractImportedFile(file);
    const snippet = extracted.text.replace(/\s+/g, ' ').trim();
    const title = fileTitle(file);
    const documentId = `doc-${Date.now()}`;
    state.document = { id: documentId, title, source: `${extracted.sourceLabel} · ${file.name}`, pageLabel: extracted.pageLabel, bodyText: extracted.text };
    state.notes = {
      unprocessed: [{ id: `h-${documentId}`, type: 'unprocessed', time: '刚刚', quote: snippet.slice(0, 220), content: `这段内容来自刚导入的${extracted.sourceLabel.replace('本地 ', '')}，等待你的判断。` }],
      judgement: [],
      questions: []
    };
    persist();
    state.activeTab = 'unprocessed';
    state.readerPanel = 'notes';
    switchView('reader');
    showToast(`已导入“${title}”，第一处文本已放入未消化`);
  } catch (error) {
    showToast(error instanceof Error ? error.message : '无法读取这个文件');
  }
}

function toggleJudgementStatus(id) {
  const note = state.notes.judgement.find(item => item.id === id);
  if (!note) return;
  note.status = note.status === 'settled' ? 'open' : 'settled';
  persist();
  renderNotes();
  if (state.activeView === 'uncertainty') switchView('uncertainty');
  showToast(note.status === 'settled' ? '已标记为已核对，仍可随时重新打开' : '已重新放回悬而未决');
}

function renderUncertaintyView() {
  const notes = state.notes.judgement.filter(note => note.status !== 'settled');
  const cards = notes.length ? notes.map(note => `<article class="uncertainty-card"><div class="uncertainty-card-head"><span class="uncertainty-chip">悬而未决</span><span>${escapeHTML(note.time)}</span></div><p class="uncertainty-quote">“${escapeHTML(note.quote || '来自阅读中的一处停留')}”</p><h3>${escapeHTML(note.content)}</h3><p class="uncertainty-prompt">下一次回看时，只需要问自己：我现在更接近相信，还是更清楚地知道自己仍然不知道？</p><div class="uncertainty-actions"><button class="pill-button" type="button" data-uncertainty-action="evolution" data-id="${escapeHTML(note.id)}">查看演化</button><button class="pill-button settle" type="button" data-uncertainty-action="settle" data-id="${escapeHTML(note.id)}">标为已核对</button></div></article>`).join('') : `<div class="uncertainty-empty"><div class="empty-icon">◌</div><h3>现在没有需要急着回答的事</h3><p>新的判断会先停留在这里，直到你准备好再次看见它。</p></div>`;
  return `<section class="uncertainty-view"><div class="view-heading"><div><div class="doc-eyebrow">给“我不知道”留一块地方</div><h1>悬而未决</h1><p>这里保存还没有定型的判断。它们不需要马上变成结论。</p></div><div class="uncertainty-motto">慢一点，也是一种判断。</div></div><div class="uncertainty-intro"><span class="uncertainty-orb">◌</span><div><strong>不确定性不是待办事项</strong><p>海棠 Not 不会替你关闭这些问题。你可以在下一次阅读中重新打开它们，也可以承认自己改变了想法。</p></div></div><div class="uncertainty-grid">${cards}</div></section>`;
}

function bindGlobal() {
  $$('.nav-item').forEach(item => item.addEventListener('click', () => switchView(item.dataset.view)));
  syncNavigation();
  $('#aiToggle')?.addEventListener('click', () => {
    state.aiEnabled = !state.aiEnabled;
    const toggle = $('#aiToggle');
    toggle.classList.toggle('on', state.aiEnabled);
    toggle.setAttribute('aria-checked', String(state.aiEnabled));
    persist();
    showToast(state.aiEnabled ? '辅助已开启。它只会生成追问候选，不会替你回答' : '辅助已关闭，回到纯笔记状态');
  });
  if (state.aiEnabled) { $('#aiToggle')?.classList.add('on'); $('#aiToggle')?.setAttribute('aria-checked', 'true'); }
  $('#saveQuestions').addEventListener('click', saveQuestions);
  $('#saveJudgement').addEventListener('click', saveJudgement);
  $$('[data-close-modal]').forEach(button => button.addEventListener('click', () => closeModal(button.dataset.closeModal)));
  $$('.modal-backdrop').forEach(backdrop => backdrop.addEventListener('click', event => { if (event.target === backdrop) closeModal(backdrop.id); }));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') $$('.modal-backdrop:not(.hidden)').forEach(modal => closeModal(modal.id)); });
  $('#addDocument')?.addEventListener('click', () => $('#documentInput').click());
  $('.document-row')?.addEventListener('click', openDocumentPicker);
  $('#documentInput').addEventListener('change', event => {
    const input = event.target;
    const file = input.files[0];
    input.value = '';
    importDocument(file);
  });
  $('#settingsButton')?.addEventListener('click', () => openModal('backupModal'));
  $('#syncToggle').addEventListener('change', event => setSyncMode(event.target.checked));
  $('#documentSearch')?.addEventListener('input', renderDocumentPicker);
  $('#exportData').addEventListener('click', exportLocalData);
  $('#exportMarkdown').addEventListener('click', exportMarkdown);
  $('#importData').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', event => {
    const input = event.target;
    const file = input.files[0];
    input.value = '';
    importLocalData(file);
  });
  $('#searchButton')?.addEventListener('click', () => { openModal('searchModal'); $('#searchInput').value = ''; renderSearchResults(); setTimeout(() => $('#searchInput').focus(), 0); });
  $('#searchInput').addEventListener('input', event => renderSearchResults(event.target.value));
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openModal('searchModal');
      $('#searchInput').value = '';
      renderSearchResults();
      setTimeout(() => $('#searchInput').focus(), 0);
    }
  });
  document.addEventListener('click', event => { if (event.target.closest('#noteMenu')) showToast('笔记空间保持原始顺序，暂不自动归类'); });
  document.addEventListener('click', event => { if (event.target.closest('#recordButton')) toggleRecording(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && document.body.classList.contains('focus-mode') && !$$('.modal-backdrop:not(.hidden)').length) toggleFocusMode(); });
  bindReaderWorkspace();
  syncToggleState();
  if (!state.syncEnabled) setSyncStatus('本地草稿 · 仅本地');
}

hydrate();
bindGlobal();
switchView('start');
runIntroAnimation();
hydrateRemote();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('/sw.js').catch(() => {});
