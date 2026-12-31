import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const $ = (selector) => document.querySelector(selector);
const state = { client: null, user: null, projects: [] };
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

async function authSubmit(event) {
  event.preventDefault();
  if (!state.client) return notify("سامانهٔ ورود هنوز پیکربندی نشده است؛ اتصال مرکزی باید توسط مدیر سامانه راه‌اندازی شود.", "error");
  const button = $("#auth-submit");
  setBusy(button, true, "در حال ارسال لینک…");
  try {
    const email = $("#email").value.trim().toLowerCase();
    const { error } = await state.client.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true }
    });
    if (error) throw error;
    notify("لینک ورود/ثبت‌نام به ایمیلت ارسال شد. صندوق ورودی و پوشهٔ هرزنامه را بررسی کن.", "success");
    $("#auth-form").reset();
  } catch (error) {
    notify(error.message || "ارسال لینک ورود انجام نشد.", "error");
  } finally {
    setBusy(button, false, "ادامه با ایمیل");
  }
}

