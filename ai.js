(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const PASSWORD_KEY = 'creatordesk_app_password_session';
  const state = { messages: [], busy: false, lastVideoReport: '', health: null };
  const channelSettings = () => {
    try {
      const stored = JSON.parse(localStorage.getItem('creatordesk_workspace_v1') || 'null');
      return stored?.settings || { channelName: 'Tech Explained', focus: 'Technology education' };
    } catch { return { channelName: 'Tech Explained', focus: 'Technology education' }; }
  };
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast = (message) => {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 2800);
  };
  const password = () => sessionStorage.getItem(PASSWORD_KEY) || '';
  const headers = (json = true) => {
    const h = {};
    if (json) h['Content-Type'] = 'application/json';
    if (password()) h['x-app-password'] = password();
    return h;
  };
  function apiUrl(path) {
    const configured = (localStorage.getItem('creatordesk_api_base') || '').trim();
    if (!configured) return path;
    return new URL(path, configured.replace(/\/+$/, '') + '/').toString();
  }
  async function api(path, body) {
    const response = await fetch(apiUrl(path), {
      method: body === undefined ? 'GET' : 'POST',
      headers: headers(body !== undefined),
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store'
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) {
      sessionStorage.removeItem(PASSWORD_KEY);
      $('#aiAccessPanel').hidden = false;
      $('#aiAccessPassword').value = '';
      throw new Error('The app password is missing or incorrect. Enter it again above.');
    }
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    return data;
  }
  function updateStatus(healthy, text) {
    const dot = $('#aiStatusDot');
    const label = $('#aiStatusText');
    if (dot) { dot.classList.toggle('warn', !healthy); dot.style.background = healthy ? 'var(--green)' : 'var(--yellow)'; }
    if (label) label.textContent = text;
  }
  async function refreshHealth() {
    try {
      const h = await api('/api/health');
      state.health = h;
      const configured = h.aiConfigured;
      updateStatus(configured, configured ? `Gemini connected · ${h.model}` : 'Gemini API key not configured on server');
      $('#aiConnectionInfo').querySelector('strong').textContent = h.model || 'Gemini Helium';
      $('#aiConnectionInfo').querySelector('span').textContent = configured ? `AI ready · ${h.youtubeConfigured ? 'YouTube search ready' : 'YouTube metadata search optional'} · server-side key` : 'Set GEMINI_API_KEY on the server to enable AI chat and video analysis.';
      $('#aiAccessPanel').hidden = !h.authRequired || Boolean(h.authenticated);
      $('#aiChannelContext').textContent = `${channelSettings().channelName || 'Tech Explained'} · ${channelSettings().focus || 'Technology education'}`;
      return h;
    } catch (error) {
      updateStatus(false, 'CreatorDesk server not reachable');
      $('#aiConnectionInfo').querySelector('span').textContent = location.protocol === 'file:' || location.protocol === 'https:' && location.hostname === 'appassets.androidplatform.net' ? 'Set your deployed HTTPS CreatorDesk server address in Settings & backup to connect Gemini.' : 'Open CreatorDesk through its Node server. Opening the HTML file directly will not connect to Gemini.';
      return null;
    }
  }
  function appendMessage(role, text, thinking = false) {
    const list = $('#aiChatMessages');
    const item = document.createElement('div');
    item.className = `ai-message ${role}`;
    const avatar = document.createElement('div');
    avatar.className = 'ai-message-avatar';
    avatar.textContent = role === 'assistant' ? 'CD' : 'YOU';
    const body = document.createElement('div');
    body.className = 'ai-message-body';
    const who = document.createElement('strong');
    who.textContent = role === 'assistant' ? 'CreatorDesk AI · Gemini' : 'You';
    const p = document.createElement('p');
    p.textContent = text;
    if (thinking) p.className = 'ai-thinking';
    body.append(who, p);
    item.append(avatar, body);
    list.append(item);
    list.scrollTop = list.scrollHeight;
    return p;
  }
  function setBusy(value) {
    state.busy = value;
    $('#sendAiMessage').disabled = value;
    $('#aiMessage').disabled = value;
    $('#videoAnalysisForm').classList.toggle('ai-busy', value && $('#videoAnalysisForm').dataset.busy === 'yes');
  }
  async function sendChat(message) {
    const text = String(message || '').trim();
    if (!text || state.busy) return;
    if (!state.health) await refreshHealth();
    if (!state.health?.aiConfigured) { toast('Gemini is not configured on the server yet.'); return; }
    state.messages.push({ role: 'user', text });
    appendMessage('user', text);
    $('#aiMessage').value = '';
    setBusy(true);
    const waiting = appendMessage('assistant', 'Thinking through your request…', true);
    try {
      const settings = channelSettings();
      const workspace = {
        channelName: settings.channelName || 'Tech Explained',
        focus: settings.focus || 'Technology education',
        creatorLevel: 'beginner',
        budget: 'zero-budget / free-first',
        production: 'smartphone-first, one-person creator',
        audience: 'global beginners interested in technology, cybersecurity and programming'
      };
      const history = state.messages.slice(-9, -1).map(m => ({ role: m.role, text: m.text }));
      const result = await api('/api/chat', { message: text, history, workspace });
      waiting.textContent = result.text || 'Gemini returned an empty response.';
      state.messages.push({ role: 'assistant', text: result.text || '' });
    } catch (error) {
      waiting.textContent = `I couldn't complete that request. ${error.message}`;
    } finally {
      waiting.classList.remove('ai-thinking');
      setBusy(false);
      $('#aiMessage').focus();
    }
  }
  function saveReportToResearch() {
    if (!state.lastVideoReport) return;
    window.dispatchEvent(new CustomEvent('creatordesk:save-research', { detail: { text: state.lastVideoReport } }));
  }
  function canonicalYoutubeUrl(input) {
    let url;
    try { url = new URL(input.trim()); } catch { throw new Error('Enter a valid public YouTube URL.'); }
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    let id = '';
    if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0] || '';
    else if (['youtube.com','m.youtube.com','music.youtube.com'].includes(host)) {
      id = url.searchParams.get('v') || (url.pathname.match(/^\/(?:shorts|live|embed)\/([^/?]+)/) || [])[1] || '';
    } else throw new Error('Only youtube.com and youtu.be links are supported.');
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Error('That link does not contain a valid YouTube video ID.');
    return `https://www.youtube.com/watch?v=${id}`;
  }
  async function analyseVideo(inputUrl) {
    if (state.busy) return;
    let url;
    try { url = canonicalYoutubeUrl(inputUrl); }
    catch (error) { toast(error.message); return; }
    if (!state.health) await refreshHealth();
    if (!state.health?.aiConfigured) { toast('Gemini is not configured on the server yet.'); return; }
    const button = $('#analyseVideoButton');
    const resultPanel = $('#videoAnalysisResultPanel');
    const result = $('#videoAnalysisResult');
    resultPanel.hidden = false;
    result.textContent = 'Sending the public video to Gemini. Long videos may take a little longer to inspect…';
    $('#videoAnalysisResultTitle').textContent = 'Analysing: ' + url;
    button.disabled = true;
    button.textContent = 'Gemini is watching…';
    $('#videoAnalysisForm').dataset.busy = 'yes';
    setBusy(true);
    try {
      const focus = $('#videoAnalysisFocus').value;
      const data = await api('/api/analyze-video', { url, focus });
      state.lastVideoReport = `Source: ${url}\n\n${data.text || ''}`;
      result.textContent = data.text || 'Gemini returned no report.';
      $('#videoAnalysisResultTitle').textContent = 'Gemini report';
      $('#copyVideoAnalysis').disabled = !data.text;
      $('#saveVideoAnalysis').disabled = !data.text;
    } catch (error) {
      result.textContent = `Video analysis could not be completed.\n\n${error.message}\n\nCheck that the link is public, that Gemini video analysis is available for your API project, and that the free-tier quota has not been reached.`;
      state.lastVideoReport = '';
    } finally {
      button.disabled = false;
      button.textContent = 'Analyse this video with Gemini';
      setBusy(false);
      delete $('#videoAnalysisForm').dataset.busy;
    }
  }

  window.addEventListener('creatordesk:api-server-changed', refreshHealth);
  $('#aiChatForm').addEventListener('submit', e => { e.preventDefault(); sendChat($('#aiMessage').value); });
  $('#videoAnalysisForm').addEventListener('submit', e => { e.preventDefault(); analyseVideo($('#videoAnalysisUrl').value); });
  $('#refreshAiStatus').addEventListener('click', refreshHealth);
  $('#clearAiChat').addEventListener('click', () => {
    state.messages = [];
    $('#aiChatMessages').innerHTML = '';
    appendMessage('assistant', 'Chat cleared. What would you like to work on next?');
  });
  $('#aiAccessForm').addEventListener('submit', async e => {
    e.preventDefault();
    const entered = $('#aiAccessPassword').value;
    if (!entered) return;
    sessionStorage.setItem(PASSWORD_KEY, entered);
    const h = await refreshHealth();
    if (h && (!h.authRequired || h.authenticated)) {
      $('#aiAccessPanel').hidden = true;
      toast('Private CreatorDesk access saved for this tab.');
    } else {
      sessionStorage.removeItem(PASSWORD_KEY);
      $('#aiAccessPanel').hidden = false;
      toast('That app password is incorrect.');
    }
  });
  $$('[data-ai-suggestion]').forEach(button => button.addEventListener('click', () => sendChat(button.dataset.aiSuggestion)));
  window.addEventListener('creatordesk:ask-ai', e => {
    const prompt = e.detail?.prompt;
    if (!prompt) return;
    document.querySelectorAll('.page').forEach(page => page.classList.toggle('active', page.id === 'page-ai'));
    document.querySelectorAll('.nav-item[data-page]').forEach(nav => nav.classList.toggle('active', nav.dataset.page === 'ai'));
    $('#pageCrumb').textContent = 'CreatorDesk AI';
    $('#sidebar').classList.remove('open');
    sendChat(prompt);
  });
  window.addEventListener('creatordesk:analyse-video', e => {
    document.querySelectorAll('.page').forEach(page => page.classList.toggle('active', page.id === 'page-ai'));
    document.querySelectorAll('.nav-item[data-page]').forEach(nav => nav.classList.toggle('active', nav.dataset.page === 'ai'));
    $('#pageCrumb').textContent = 'CreatorDesk AI';
    $('#videoAnalysisUrl').value = e.detail?.url || '';
    analyseVideo($('#videoAnalysisUrl').value);
  });
  $('#copyVideoAnalysis').addEventListener('click', async () => {
    const text = state.lastVideoReport;
    if (!text) return;
    try { await navigator.clipboard.writeText(text); toast('Video report copied.'); }
    catch { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); toast('Video report copied.'); }
  });
  $('#saveVideoAnalysis').addEventListener('click', saveReportToResearch);
  refreshHealth();
})();
