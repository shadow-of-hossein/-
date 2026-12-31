const TYPES = ["game", "chat", "app", "vpn"];
const labels = { all: "همه ارتباط‌ها", game: "بازی", chat: "چت", app: "اپلیکیشن", vpn: "VPN" };
const icons = { game: "🎮", chat: "💬", app: "▣", vpn: "◈" };
const $ = (id) => document.getElementById(id);
let apiBase = localStorage.getItem("cc-api-base") || "";
let adminToken = sessionStorage.getItem("cc-admin-session") || "";
let items = [];
let activeFilter = "all";
let searchTerm = "";
let toastTimer;

function cleanBase(value) {
  return value.trim().replace(/\/+$/, "");
}
async function api(path, options = {}) {
  const headers = { "content-type": "application/json", ...(options.headers || {}) };
  if (adminToken) headers.authorization = "Bearer " + adminToken;
  const response = await fetch(apiBase + path, { ...options, headers, cache: "no-store" });
  let data;
  try { data = await response.json(); } catch { throw new Error("پاسخ سرور معتبر نیست."); }
  if (!response.ok || data.ok === false) {
    if (response.status === 401) disconnect(false);
    throw new Error(data.error || "ارتباط با سرور ناموفق بود.");
  }
  return data;
}
function toast(message, error = false) {
  const el = $("toast");
  el.textContent = message;
  el.classList.toggle("error", error);
  el.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("visible"), 2800);
}
function setConnection(connected, message) {
  $("connection-indicator").textContent = connected ? "متصل" : "متصل نیست";
  $("connection-indicator").classList.toggle("connected", connected);
  $("connection-status").textContent = message;
}
function disconnect(showMessage = true) {
  adminToken = "";
  sessionStorage.removeItem("cc-admin-session");
  items = [];
  render();
  setConnection(false, "نشست مدیر فعال نیست. برای دسترسی به اپلیکیشن‌ها دوباره متصل شو.");
  if (showMessage) toast("اتصال مدیر قطع شد.");
}
async function loadApps() {
  const data = await api("/_api/central/admin/apps", { method: "GET" });
  items = Array.isArray(data.apps) ? data.apps : [];
  render();
  setConnection(true, items.length + " اپلیکیشن از دیتابیس مرکزی دریافت شد.");
  $("total-count").textContent = items.length.toLocaleString("fa-IR");
}
$("api-url").value = apiBase;
$("connect-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  apiBase = cleanBase($("api-url").value);
  if (!/^https?:\/\//i.test(apiBase)) return toast("آدرس API باید با https:// یا http:// شروع شود.", true);
  $("connection-status").textContent = "در حال اتصال...";
  try {
    const response = await fetch(apiBase + "/_api/central/admin/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: $("admin-password").value }),
      cache: "no-store"
    });
    const data = await response.json();
    if (!response.ok || !data.token) throw new Error(data.error || "ورود مدیر ناموفق بود.");
    adminToken = data.token;
    sessionStorage.setItem("cc-admin-session", adminToken);
    localStorage.setItem("cc-api-base", apiBase);
    $("admin-password").value = "";
    await loadApps();
    toast("اتصال به بک‌اند مرکزی برقرار شد.");
  } catch (error) {
    disconnect(false);
    setConnection(false, error.message || "اتصال برقرار نشد.");
    toast(error.message || "اتصال برقرار نشد.", true);
  }
});
document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => show(button.dataset.page)));
document.querySelectorAll("[data-filter]").forEach(button => button.addEventListener("click", () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach(row => row.classList.toggle("active", row.dataset.filter === activeFilter));
  render();
}));
function show(page) {
  document.querySelectorAll(".view").forEach(view => view.classList.toggle("hidden", view.id !== page));
  if (page === "manage") render();
  if (page === "home") $("total-count").textContent = items.length.toLocaleString("fa-IR");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
$("create-form").addEventListener("submit", async event => {
  event.preventDefault();
  if (!adminToken) return toast("ابتدا به بک‌اند مرکزی متصل شو.", true);
  const type = new FormData(event.currentTarget).get("type");
  const name = $("service-name").value.trim();
  if (!TYPES.includes(type) || !name || name.length > 80) return toast("نام یا نوع اپلیکیشن معتبر نیست.", true);
  try {
    const data = await api("/_api/central/admin/apps", { method: "POST", body: JSON.stringify({ name }) });
    items.unshift(data.app);
    $("service-name").value = "";
    activeFilter = type;
    document.querySelectorAll("[data-filter]").forEach(row => row.classList.toggle("active", row.dataset.filter === activeFilter));
    render();
    $("new-api-key").value = data.apiKey;
    $("key-dialog").showModal();
    show("manage");
    toast("اپلیکیشن و کلید اختصاصی ساخته شد.");
  } catch (error) { toast(error.message, true); }
});
$("record-search").addEventListener("input", event => {
  searchTerm = event.target.value.trim().toLocaleLowerCase();
  render();
});
function render() {
  for (const type of TYPES) $("count-" + type).textContent = items.length.toLocaleString("fa-IR");
  for (const type of TYPES) $("count-" + type).textContent = items.filter(item => item.type === type).length.toLocaleString("fa-IR");
  $("count-all").textContent = items.length.toLocaleString("fa-IR");
  $("total-count").textContent = items.length.toLocaleString("fa-IR");
  $("records-title").textContent = labels[activeFilter] || labels.all;
  const list = $("records");
  list.replaceChildren();
  const filtered = items.filter(item => (activeFilter === "all" || item.type === activeFilter) &&
    (item.name.toLocaleLowerCase().includes(searchTerm) || item.id.toLocaleLowerCase().includes(searchTerm)));
  $("visible-count").textContent = filtered.length.toLocaleString("fa-IR") + " مورد";
  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty";
    const p = document.createElement("p");
    p.textContent = adminToken ? "در این بخش هنوز اپلیکیشنی ثبت نشده است." : "برای دیدن اپلیکیشن‌ها ابتدا به بک‌اند متصل شو.";
    empty.append(p);
    list.append(empty);
    return;
  }
  for (const item of filtered) list.append(makeCard(item));
}
function makeCard(item) {
  const card = document.createElement("article");
  card.className = "record-card";
  const head = document.createElement("div");
  head.className = "record-heading";
  const title = document.createElement("div");
  title.className = "record-title";
  const icon = document.createElement("span");
  icon.className = "record-icon";
  icon.textContent = icons[item.type] || "▣";
  const name = document.createElement("b");
  name.textContent = item.name;
  title.append(icon, name);
  const status = document.createElement("span");
  status.className = "status";
  status.textContent = "فعال";
  head.append(title, status);
  const details = document.createElement("div");
  details.className = "record-details";
  details.append(detail("شناسه اپلیکیشن", item.id), detail("کلید API", "ذخیره امن؛ فقط یک‌بار نمایش"), detail("تاریخ ساخت", formatDate(item.createdAt)));
  const actions = document.createElement("div");
  actions.className = "record-actions";
  actions.append(action("کپی شناسه", () => copy(item.id)), action("ویرایش نام", () => edit(item)), action("ابطال کلید", () => revoke(item), true));
  card.append(head, details, actions);
  return card;
}
function detail(label, value) {
  const wrap = document.createElement("div");
  wrap.className = "detail";
  const key = document.createElement("span");
  key.textContent = label;
  const val = document.createElement("b");
  val.textContent = value;
  wrap.append(key, val);
  return wrap;
}
function action(label, callback, danger = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  if (danger) button.className = "danger";
  button.addEventListener("click", callback);
  return button;
}
function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("fa-IR");
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast("کپی شد.");
  } catch { toast("کپی در این مرورگر در دسترس نیست.", true); }
}
function edit(item) {
  $("edit-id").value = item.id;
  $("edit-name").value = item.name;
  $("edit-dialog").showModal();
  $("edit-name").focus();
}
$("edit-form").addEventListener("submit", async event => {
  if (event.submitter?.id !== "save-edit") return;
  event.preventDefault();
  const id = $("edit-id").value;
  const name = $("edit-name").value.trim();
  if (!name || name.length > 80) return toast("نام باید بین ۱ تا ۸۰ نویسه باشد.", true);
  try {
    const data = await api("/_api/central/admin/apps/" + encodeURIComponent(id), { method: "PATCH", body: JSON.stringify({ name }) });
    items = items.map(item => item.id === id ? data.app : item);
    $("edit-dialog").close();
    render();
    toast("نام اپلیکیشن تغییر کرد.");
  } catch (error) { toast(error.message, true); }
});
async function revoke(item) {
  if (!confirm("کلید و دسترسی اپلیکیشن «" + item.name + "» باطل شود؟ این عملیات قابل بازگشت نیست.")) return;
  try {
    await api("/_api/central/admin/apps/" + encodeURIComponent(item.id), { method: "DELETE" });
    items = items.filter(row => row.id !== item.id);
    render();
    toast("کلید اپلیکیشن باطل شد.");
  } catch (error) { toast(error.message, true); }
}
$("refresh-apps").addEventListener("click", async () => {
  try { await loadApps(); toast("فهرست بروزرسانی شد."); }
  catch (error) { toast(error.message, true); }
});
$("export-backup").addEventListener("click", () => {
  const payload = { schemaVersion: 2, exportedAt: new Date().toISOString(), apps: items.map(({ id, name, createdAt }) => ({ id, name, createdAt })) };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "hossein-central-api-apps.json";
  a.click();
  URL.revokeObjectURL(url);
  toast("فهرست اپلیکیشن‌ها دریافت شد؛ کلیدها در فایل نیستند.");
});
$("copy-new-key").addEventListener("click", () => copy($("new-api-key").value));
document.querySelectorAll("[data-filter]").forEach(row => row.classList.toggle("active", row.dataset.filter === activeFilter));
if (apiBase) $("api-url").value = apiBase;
if (apiBase && adminToken) {
  loadApps().catch(error => {
    disconnect(false);
    setConnection(false, error.message || "نشست مدیر منقضی شده است.");
  });
} else {
  setConnection(false, "برای ساخت و مدیریت کلیدهای واقعی، به آدرس API و رمز مدیر نیاز است.");
}
show("home");
