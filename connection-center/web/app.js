const CONNECTION_TYPES = ['game', 'chat', 'app', 'vpn'];

const STORAGE_KEY = 'connection-center-demo-v2';
const labels = { game: 'بازی', chat: 'چت', app: 'اپلیکیشن', vpn: 'VPN' };
const icons = { game: '🎮', chat: '💬', app: '▣', vpn: '◈' };
let memoryItems = [];
let activeFilter = null;
let items = load();

const $ = (id) => document.getElementById(id);
function load() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value ? JSON.parse(value) : [];
  } catch {
    return memoryItems;
  }
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
  catch { memoryItems = items; }
}
function makeSecret() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return [...bytes].map(v => v.toString(16).padStart(2, '0')).join('');
}
function createItem(name, type) {
  const cleanName = name.trim();
  if (!cleanName || cleanName.length > 80) throw new Error('نام باید بین ۱ تا ۸۰ نویسه باشد.');
  if (!CONNECTION_TYPES.includes(type)) throw new Error('نوع ارتباط معتبر نیست.');
  return {
    id: crypto.randomUUID(), name: cleanName, type,
    status: 'pending_provider', publicIp: null, endpoint: null,
    clientSecret: makeSecret(), clientCount: 0, createdAt: new Date().toISOString()
  };
}
function show(page) {
  document.querySelectorAll('.view').forEach(view => view.classList.toggle('hidden', view.id !== page));
  if (page === 'manage') render();
  if (page === 'home') $('total-count').textContent = items.length.toLocaleString('fa-IR');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
document.querySelectorAll('[data-page]').forEach(button => button.addEventListener('click', () => show(button.dataset.page)));
document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll('[data-filter]').forEach(row => row.classList.toggle('active', row.dataset.filter === activeFilter));
  render();
}));

$('create-form').addEventListener('submit', event => {
  event.preventDefault();
  try {
    const type = new FormData(event.currentTarget).get('type');
    items.unshift(createItem($('service-name').value, type));
    save();
    $('service-name').value = '';
    activeFilter = type;
    show('manage');
    render();
    toast('ارتباط آزمایشی ساخته شد.');
  } catch (error) { toast(error.message, true); }
});

function render() {
  for (const type of CONNECTION_TYPES) {
    $('count-' + type).textContent = items.filter(item => item.type === type).length.toLocaleString('fa-IR');
  }
  $('total-count').textContent = items.length.toLocaleString('fa-IR');
  const list = $('records');
  list.replaceChildren();
  if (!activeFilter) {
    $('records-title').textContent = 'یک دسته را انتخاب کن';
    list.append(emptyState('برای دیدن ارتباط‌ها، یکی از دسته‌های بالا را انتخاب کن.'));
    return;
  }
  $('records-title').textContent = labels[activeFilter];
  const filtered = items.filter(item => item.type === activeFilter);
  if (!filtered.length) {
    list.append(emptyState('در این دسته هنوز ارتباطی ساخته نشده است.'));
    return;
  }
  for (const item of filtered) list.append(makeCard(item));
}
function emptyState(message) {
  const el = document.createElement('div');
  el.className = 'empty';
  el.innerHTML = '<span class="empty-icon">◇</span>';
  const p = document.createElement('p');
  p.textContent = message;
  el.append(p);
  return el;
}
function makeCard(item) {
  const card = document.createElement('article');
  card.className = 'record-card';
  const head = document.createElement('div');
  head.className = 'record-heading';
  const title = document.createElement('div');
  title.className = 'record-title';
  const icon = document.createElement('span');
  icon.className = 'record-icon';
  icon.textContent = icons[item.type];
  const name = document.createElement('b');
  name.textContent = item.name;
  title.append(icon, name);
  const status = document.createElement('span');
  status.className = 'status';
  status.textContent = 'در انتظار سرور';
  head.append(title, status);
  const details = document.createElement('div');
  details.className = 'record-details';
  details.append(detail('شناسه', item.id), detail('IP عمومی', 'هنوز تخصیص داده نشده'), detail('کاربران فعال', '—'));
  const actions = document.createElement('div');
  actions.className = 'record-actions';
  actions.append(action('کپی کلید آزمایشی', () => copy(item.clientSecret)), action('ویرایش نام', () => edit(item)), action('حذف', () => remove(item), true));
  card.append(head, details, actions);
  return card;
}
function detail(label, value) {
  const wrap = document.createElement('div');
  wrap.className = 'detail';
  const key = document.createElement('span');
  key.textContent = label;
  const val = document.createElement('b');
  val.textContent = value;
  wrap.append(key, val);
  return wrap;
}
function action(label, callback, danger = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  if (danger) button.className = 'danger';
  button.addEventListener('click', callback);
  return button;
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast('کلید آزمایشی کپی شد.');
  } catch {
    const input = document.createElement('textarea');
    input.value = value;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.append(input);
    input.select();
    const ok = document.execCommand('copy');
    input.remove();
    toast(ok ? 'کلید آزمایشی کپی شد.' : 'کپی در این مرورگر پشتیبانی نمی‌شود.', !ok);
  }
}
function edit(item) {
  $('edit-id').value = item.id;
  $('edit-name').value = item.name;
  $('edit-dialog').showModal();
  $('edit-name').focus();
}
$('edit-form').addEventListener('submit', event => {
  if (event.submitter?.id !== 'save-edit') return;
  event.preventDefault();
  const item = items.find(row => row.id === $('edit-id').value);
  const name = $('edit-name').value.trim();
  if (!item || !name || name.length > 80) return toast('نام باید بین ۱ تا ۸۰ نویسه باشد.', true);
  item.name = name;
  save();
  $('edit-dialog').close();
  render();
  toast('نام ارتباط تغییر کرد.');
});
function remove(item) {
  if (!confirm('ارتباط «' + item.name + '» حذف شود؟')) return;
  items = items.filter(row => row.id !== item.id);
  save();
  render();
  toast('ارتباط حذف شد.');
}
let toastTimer;
function toast(message, error = false) {
  const el = $('toast');
  el.textContent = message;
  el.classList.toggle('error', error);
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
}
show('home');
