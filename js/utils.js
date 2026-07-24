export const deepClone = (value) => value == null ? value : JSON.parse(JSON.stringify(value));
export const nowISO = () => new Date().toISOString();
export const todayISO = () => window.dayjs().format('YYYY-MM-DD');
export const tomorrowISO = () => window.dayjs().add(1, 'day').format('YYYY-MM-DD');
export const formatDate = (value, fallback = '—') => value ? window.dayjs(value).format('D MMM YYYY') : fallback;
export const formatDateTime = (value, fallback = '—') => value ? window.dayjs(value).format('D MMM YYYY, HH:mm') : fallback;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));
export const average = (values) => values.length ? values.reduce((a,b) => a + Number(b || 0), 0) / values.length : 0;
export const sum = (values) => values.reduce((a,b) => a + Number(b || 0), 0);
export const percent = (part, total) => total > 0 ? Math.round((part / total) * 100) : 0;
export const titleCase = (value = '') => String(value).replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
export const slugify = (value='') => value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const escapeHTML = (value='') => String(value).replace(/[&<>'"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[char]));
export const sanitizeHTML = (html='') => window.DOMPurify ? window.DOMPurify.sanitize(html, {FORBID_TAGS:['script','style','iframe','object','embed'], FORBID_ATTR:['onerror','onclick','onload']}) : escapeHTML(html);
export const stripHTML = (html='') => {
  const div = document.createElement('div');
  div.innerHTML = sanitizeHTML(html);
  return (div.textContent || '').trim();
};
export const isEmptyRichText = (html='') => !stripHTML(html.replace(/<p><br><\/p>/gi,''));
export const toNumber = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
export const uid = () => crypto?.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
export const debounce = (fn, wait=300) => { let timer; return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), wait); }; };
export const sortByDateDesc = (a,b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
export const daysBetween = (a,b) => Math.abs(window.dayjs(a).startOf('day').diff(window.dayjs(b).startOf('day'),'day'));
export const daysUntil = (date) => window.dayjs(date).startOf('day').diff(window.dayjs().startOf('day'),'day');
export const durationText = (minutes=0) => {
  const n = Math.max(0, Number(minutes)||0); const h = Math.floor(n/60); const m = n%60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
};
export const getFormData = (form) => {
  const data = {};
  new FormData(form).forEach((value,key) => {
    if (key.endsWith('[]')) {
      const clean = key.slice(0,-2); data[clean] = data[clean] || []; data[clean].push(value);
    } else if (Object.prototype.hasOwnProperty.call(data,key)) {
      data[key] = Array.isArray(data[key]) ? [...data[key], value] : [data[key], value];
    } else data[key] = value;
  });
  form.querySelectorAll('input[type="checkbox"][name]:not([name$="[]"])').forEach(el => data[el.name] = el.checked);
  return data;
};
export const downloadText = (filename, text, type='application/json') => {
  const blob = new Blob([text], {type}); const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
export const readFileText = (file, maxBytes=5_000_000) => new Promise((resolve,reject) => {
  if (!file) return reject(new Error('No file selected.'));
  if (file.size > maxBytes) return reject(new Error('The file is larger than the 5 MB import limit.'));
  const reader = new FileReader(); reader.onerror = () => reject(new Error('Could not read the file.')); reader.onload = () => resolve(String(reader.result)); reader.readAsText(file);
});
export const statusBadge = (status='active') => {
  const map = {completed:'success',active:'primary',ontrack:'success','on track':'success',blocked:'danger','at risk':'danger',overdue:'danger',missed:'danger',paused:'warning','needs attention':'warning',draft:'info',upcoming:'info',archived:'',abandoned:'',not_started:'', 'not started':''};
  return `<span class="badge badge-${map[String(status).toLowerCase()] || ''}">${escapeHTML(titleCase(status))}</span>`;
};
export const toast = (message, type='info', timeout=3600) => {
  const region = document.querySelector('#toast-region'); if (!region) return;
  const item = document.createElement('div'); item.className = `toast ${type}`; item.setAttribute('role','status'); item.textContent = message; region.append(item);
  setTimeout(() => item.remove(), timeout);
};

const bindDialogKeyboard = (root, close) => {
  root.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); close(false); return; }
    if (event.key !== 'Tab') return;
    const focusable = [...root.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
};

export const confirmDialog = ({title='Please confirm', message='', confirmText='Confirm', danger=false}={}) => new Promise(resolve => {
  const root = document.querySelector('#modal-root');
  root.innerHTML = `<div class="modal-backdrop" data-confirm-backdrop><section class="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title" style="width:min(520px,100%)"><div class="modal-header"><h2 id="confirm-title">${escapeHTML(title)}</h2><button class="btn btn-ghost btn-icon" data-confirm="false" aria-label="Close"><i data-lucide="x"></i></button></div><div class="modal-body"><p>${escapeHTML(message)}</p></div><div class="modal-footer"><button class="btn btn-secondary" data-confirm="false">Cancel</button><button class="btn ${danger?'btn-danger':'btn-primary'}" data-confirm="true">${escapeHTML(confirmText)}</button></div></section></div>`;
  window.lucide?.createIcons();
  const close = value => { root.innerHTML=''; resolve(value); };
  root.querySelectorAll('[data-confirm]').forEach(btn => btn.addEventListener('click', () => close(btn.dataset.confirm === 'true')));
  root.querySelector('[data-confirm-backdrop]').addEventListener('click', e => { if (e.target === e.currentTarget) close(false); });
  bindDialogKeyboard(root, close);
  setTimeout(() => root.querySelector('[data-confirm="true"]')?.focus(), 0);
});
export const openModal = ({title, body, footer='', wide=false, onOpen}={}) => {
  const root = document.querySelector('#modal-root');
  root.innerHTML = `<div class="modal-backdrop" data-modal-backdrop><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" ${wide?'style="width:min(1100px,100%)"':''}><div class="modal-header"><h2 id="modal-title">${escapeHTML(title)}</h2><button class="btn btn-ghost btn-icon" data-close-modal aria-label="Close"><i data-lucide="x"></i></button></div><div class="modal-body">${body}</div>${footer?`<div class="modal-footer">${footer}</div>`:''}</section></div>`;
  const close = () => { root.innerHTML=''; };
  root.querySelector('[data-close-modal]').addEventListener('click', close);
  root.querySelector('[data-modal-backdrop]').addEventListener('click', e => { if (e.target === e.currentTarget) close(); });
  window.lucide?.createIcons();
  bindDialogKeyboard(root, close);
  onOpen?.(root, close);
  setTimeout(() => root.querySelector('input,select,textarea,button')?.focus(), 0);
  return close;
};
export const renderEmpty = (title, message, icon='inbox') => `<div class="empty-state"><i data-lucide="${icon}"></i><h3>${escapeHTML(title)}</h3><p>${escapeHTML(message)}</p></div>`;
export const arrayify = value => Array.isArray(value) ? value : value ? [value] : [];
export const parseTags = value => String(value||'').split(',').map(x=>x.trim()).filter(Boolean);
export const recordTitle = (record,type='record') => record.title || record.name || record.wishTitle || record.mainPriority || record.topic || `${titleCase(type)} record`;
export const withinDateRange = (record, from, to) => {
  const date = window.dayjs(record.date || record.planDate || record.createdAt);
  return (!from || !date.isBefore(window.dayjs(from),'day')) && (!to || !date.isAfter(window.dayjs(to),'day'));
};
export const weekKey = (value) => window.dayjs(value).startOf('week').add(1,'day').format('YYYY-MM-DD');
export const accessibleChartSummary = (label, items) => `${label}: ${items.map(([name,value])=>`${name} ${value}`).join(', ')}.`;
