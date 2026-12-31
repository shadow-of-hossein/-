import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const $ = (selector) => document.querySelector(selector);
const state = { client: null, user: null, projects: [], mode: "signin" };
const config = {
  url: localStorage.getItem("he.supabaseUrl") || "",
  key: localStorage.getItem("he.publishableKey") || "",
};

function notify(message, type = "info") {
  const box = $("#notice");
  box.textContent = message;
  box.dataset.type = type;
  box.hidden = false;
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => { box.hidden = true; }, 5000);
}

function setBusy(button, busy, label = "در حال انجام…") {
  if (!button.dataset.label) button.dataset.label = button.textContent;
  button.disabled = busy;
  button.textContent = busy ? label : button.dataset.label;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

function saveConfig(event) {
  event.preventDefault();
  const url = $("#supabase-url").value.trim().replace(/\/$/, "");
  const key = $("#publishable-key").value.trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) {
    notify("آدرس پروژه Supabase معتبر نیست.", "error");
    return;
  }
  if (!key.startsWith("sb_publishable_") && !key.startsWith("eyJ")) {
    notify("کلید عمومی Supabase معتبر نیست.", "error");
    return;
  }
  config.url = url;
  config.key = key;
  localStorage.setItem("he.supabaseUrl", url);
  localStorage.setItem("he.publishableKey", key);
  state.client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
  $("#config-status").textContent = "اتصال تنظیم شد";
  $("#config-status").className = "status-pill ready";
  notify("تنظیمات اتصال ذخیره شد. حالا وارد حساب شو.", "success");
}

function initializeConfig() {
  $("#supabase-url").value = config.url;
  $("#publishable-key").value = config.key;
  if (config.url && config.key) {
    state.client = createClient(config.url, config.key, { auth: { persistSession: true, autoRefreshToken: true } });
    $("#config-status").textContent = "تنظیمات ذخیره‌شده";
    $("#config-status").className = "status-pill ready";
  }
}

function switchAuthMode(mode) {
  state.mode = mode;
  $("#auth-submit").textContent = mode === "signup" ? "ساخت حساب" : "ورود به پنل";
  $("#auth-mode-hint").textContent = mode === "signup"
    ? "حساب مالک پلتفرم را بساز؛ ایمیل ممکن است نیاز به تأیید داشته باشد."
    : "با حساب مدیریتی Online Engine وارد شو.";
  $("#signup-tab").classList.toggle("active", mode === "signup");
  $("#signin-tab").classList.toggle("active", mode === "signin");
}

async function authSubmit(event) {
  event.preventDefault();
  if (!state.client) return notify("اول تنظیمات اتصال را وارد کن.", "error");
  const button = $("#auth-submit");
  setBusy(button, true);
  try {
    const email = $("#email").value.trim();
    const password = $("#password").value;
    const result = state.mode === "signup"
      ? await state.client.auth.signUp({ email, password })
      : await state.client.auth.signInWithPassword({ email, password });
    if (result.error) throw result.error;
    if (state.mode === "signup" && !result.data.session) {
      notify("حساب ساخته شد. ایمیلت را تأیید کن و بعد وارد شو.", "success");
      return;
    }
    state.user = result.data.user;
    await showDashboard();
    notify("ورود موفق بود.", "success");
  } catch (error) {
    notify(error.message || "ورود انجام نشد.", "error");
  } finally {
    setBusy(button, false);
  }
}

async function invokeAdmin(body) {
  if (!state.client) throw new Error("تنظیمات اتصال کامل نیست.");
  const { data, error } = await state.client.functions.invoke("engine-admin", { body });
  if (error) throw new Error(error.message || "درخواست مدیریتی ناموفق بود.");
  if (data?.error) throw new Error(data.error);
  return data;
}

async function loadProjects() {
  const data = await invokeAdmin({ action: "list" });
  state.projects = data.projects || [];
  renderProjects();
}

function projectSnippet(project) {
  return `import { OnlineEngine } from "./online-engine.js";

const online = new OnlineEngine({
  supabaseUrl: "${config.url || "https://YOUR_PROJECT.supabase.co"}",
  publishableKey: "${config.key || "sb_publishable_..."}",
  projectId: "${project.id}",
  publicKey: "${project.public_key}",
  displayName: "بازیکن"
});

await online.connect();
const roomCode = await online.createRoom(); // کد اتاق را داخل خود بازی نمایش بده
online.onChat((message) => console.log(message.text));
online.onEvent((event) => console.log(event.event, event.data));
await online.sendChat("سلام!");
await online.send("player-moved", { x: 10, y: 20 });`;
}

function renderProjects() {
  const host = $("#project-list");
  $("#project-count").textContent = String(state.projects.filter((p) => !p.revoked_at).length);
  if (!state.projects.length) {
    host.innerHTML = '<div class="empty-state"><div class="empty-icon">◇</div><strong>هنوز پروژه‌ای نساختی</strong><span>اولین بازی یا اپلیکیشنت را به موتور آنلاین وصل کن.</span></div>';
    return;
  }
  host.innerHTML = state.projects.map((project) => {
    const active = !project.revoked_at;
    return `<article class="project-card">
      <div class="project-top"><div class="project-mark">${project.kind === "game" ? "♟" : project.kind === "chat" ? "◉" : "⌘"}</div><span class="status-pill ${active ? "ready" : "muted"}">${active ? "فعال" : "لغوشده"}</span></div>
      <h3>${escapeHtml(project.name)}</h3>
      <div class="project-meta"><span>شناسه پروژه</span><code>${escapeHtml(project.id)}</code></div>
      <div class="project-meta"><span>کلید عمومی</span><code>${escapeHtml(project.public_key.slice(0, 23))}…</code></div>
      <div class="project-actions">
        <button class="button secondary copy-code" data-id="${project.id}" ${active ? "" : "disabled"}>کد اتصال</button>
        <button class="button ghost copy-public" data-key="${project.public_key}">کپی کلید عمومی</button>
        ${active ? `<button class="button danger revoke-project" data-id="${project.id}">لغو کلیدها</button>` : ""}
      </div>
    </article>`;
  }).join("");

  host.querySelectorAll(".copy-code").forEach((button) => button.addEventListener("click", async () => {
    const project = state.projects.find((item) => item.id === button.dataset.id);
    await navigator.clipboard.writeText(projectSnippet(project));
    notify("کد اتصال کپی شد.", "success");
  }));
  host.querySelectorAll(".copy-public").forEach((button) => button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(button.dataset.key);
    notify("کلید عمومی کپی شد.", "success");
  }));
  host.querySelectorAll(".revoke-project").forEach((button) => button.addEventListener("click", async () => {
    if (!confirm("کلید این پروژه لغو شود؟ اتصال نسخه‌های فعلی بازی متوقف می‌شود.")) return;
    try {
      await invokeAdmin({ action: "revoke", projectId: button.dataset.id });
      await loadProjects();
      notify("کلیدهای پروژه لغو شدند.", "success");
    } catch (error) { notify(error.message, "error"); }
  }));
}

async function createProject(event) {
  event.preventDefault();
  const button = $("#create-project");
  setBusy(button, true);
  try {
    const name = $("#project-name").value.trim();
    const kind = $("#project-kind").value;
    const data = await invokeAdmin({ action: "create", name, kind });
    await loadProjects();
    $("#project-name").value = "";
    $("#secret-value").textContent = data.secretKey;
    $("#public-value").textContent = data.project.public_key;
    $("#secret-dialog").showModal();
    notify("پروژه ساخته شد. کلید خصوصی فقط همین یک‌بار نمایش داده می‌شود.", "success");
  } catch (error) {
    notify(error.message, "error");
  } finally {
    setBusy(button, false);
  }
}

async function showDashboard() {
  $("#auth-view").hidden = true;
  $("#dashboard-view").hidden = false;
  $("#user-email").textContent = state.user?.email || "حساب مالک";
  await loadProjects();
}

async function signOut() {
  if (state.client) await state.client.auth.signOut();
  state.user = null;
  $("#dashboard-view").hidden = true;
  $("#auth-view").hidden = false;
  notify("از حساب خارج شدی.");
}

function bindEvents() {
  $("#config-form").addEventListener("submit", saveConfig);
  $("#auth-form").addEventListener("submit", authSubmit);
  $("#project-form").addEventListener("submit", createProject);
  $("#signin-tab").addEventListener("click", () => switchAuthMode("signin"));
  $("#signup-tab").addEventListener("click", () => switchAuthMode("signup"));
  $("#signout").addEventListener("click", signOut);
  $("#refresh-projects").addEventListener("click", () => loadProjects().catch((e) => notify(e.message, "error")));
  $("#copy-secret").addEventListener("click", async () => {
    await navigator.clipboard.writeText($("#secret-value").textContent);
    notify("کلید خصوصی کپی شد؛ آن را فقط در محیط امن سرور نگه دار.", "success");
  });
  $("#copy-public-value").addEventListener("click", async () => {
    await navigator.clipboard.writeText($("#public-value").textContent);
    notify("کلید عمومی کپی شد.", "success");
  });
  $("#close-secret").addEventListener("click", () => $("#secret-dialog").close());
}

async function restoreSession() {
  if (!state.client) return;
  const { data } = await state.client.auth.getSession();
  if (!data.session) return;
  state.user = data.session.user;
  try { await showDashboard(); } catch (error) { notify(error.message, "error"); }
}

initializeConfig();
bindEvents();
restoreSession();
