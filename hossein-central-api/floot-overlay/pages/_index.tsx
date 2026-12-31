import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { useAuth } from "../helpers/useAuth";
import { channels } from "../helpers/realtimeChannels";
import { useRealtimeConnectionStatus, useRealtimePresenceCount } from "../components/FlootRealtimeProvider";
import styles from "./_index.module.css";

type Backend = { id: string; name: string; createdAt: number };
type ApiKey = { id: string; name: string; prefix: string; createdAt: string; active: boolean };
const STORAGE_KEY = "hossein-central-backends-v1";
const isBackend = (value: unknown): value is Backend => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === "string" &&
    /^hb_[a-f0-9]{16}$/i.test(row.id) &&
    typeof row.name === "string" &&
    Boolean(row.name.trim()) &&
    typeof row.createdAt === "number" &&
    Number.isFinite(row.createdAt);
};
const readLegacyBackends = (): Backend[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value.filter(isBackend) : [];
  } catch {
    return [];
  }
};

export default function HomePage() {
  const [items, setItems] = useState<Backend[]>([]);
  const [name, setName] = useState("");
  const [active, setActive] = useState("");
  const [copied, setCopied] = useState("");
  const [health, setHealth] = useState<"idle" | "checking" | "ok" | "error">("idle");
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [keyName, setKeyName] = useState("");
  const [newSecret, setNewSecret] = useState("");
  const [keyBusy, setKeyBusy] = useState(false);
  const [keyError, setKeyError] = useState("");
  const [loadingBackends, setLoadingBackends] = useState(true);
  const [backendError, setBackendError] = useState("");
  const { authState, logout } = useAuth();
  const navigate = useNavigate();
  const realtime = useRealtimeConnectionStatus();
  const online = useRealtimePresenceCount(channels.presence("global"));
  const apiUrl = typeof window !== "undefined" ? `${window.location.origin}/_api/central/data` : "/_api/central/data";

  useEffect(() => {
    if (authState.type === "unauthenticated") navigate("/login", { replace: true });
  }, [authState.type, navigate]);

  useEffect(() => {
    if (authState.type !== "authenticated") {
      setItems([]);
      setLoadingBackends(authState.type === "loading");
      return;
    }

    let alive = true;
    const loadBackends = async () => {
      setLoadingBackends(true);
      setBackendError("");
      try {
        const response = await fetch("/_api/central/backends", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok || data.ok === false) throw new Error(data.error || "دریافت فهرست پروژه‌ها ناموفق بود.");

        const serverItems: Backend[] = Array.isArray(data.backends) ? data.backends.filter(isBackend) : [];
        const existingIds = new Set(serverItems.map((item) => item.id));
        const legacyItems = readLegacyBackends();

        // One-time migration preserves backend IDs so previously issued API keys remain attached.
        for (const legacy of legacyItems) {
          if (existingIds.has(legacy.id)) continue;
          const importResponse = await fetch("/_api/central/backends", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "create",
              id: legacy.id,
              name: legacy.name,
              createdAt: legacy.createdAt,
            }),
          });
          const imported = await importResponse.json();
          if (!importResponse.ok || imported.ok === false) {
            throw new Error(imported.error || "انتقال یکی از فضاهای قبلی ناموفق بود.");
          }
          if (isBackend(imported.backend)) {
            serverItems.push(imported.backend);
            existingIds.add(imported.backend.id);
          }
        }

        if (legacyItems.length > 0) localStorage.removeItem(STORAGE_KEY);
        if (alive) setItems(serverItems);
      } catch (error) {
        if (alive) setBackendError(error instanceof Error ? error.message : "خطا در دریافت فهرست پروژه‌ها.");
      } finally {
        if (alive) setLoadingBackends(false);
      }
    };

    void loadBackends();
    return () => { alive = false; };
  }, [authState.type]);

  useEffect(() => {
    if (items.length === 0) {
      setActive("");
      return;
    }
    if (!items.some((item) => item.id === active)) setActive(items[0].id);
  }, [items, active]);

  const current = useMemo(() => items.find((item) => item.id === active) || items[0], [items, active]);

  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(""), 1600);
    } catch {
      setCopied("خطا در کپی");
    }
  };

  const checkHealth = async () => {
    setHealth("checking");
    try {
      const response = await fetch("/_api/central/health", { cache: "no-store" });
      const data = await response.json();
      setHealth(response.ok && data.ok ? "ok" : "error");
    } catch {
      setHealth("error");
    }
  };

  const backendRequest = async (payload: Record<string, unknown>) => {
    const response = await fetch("/_api/central/backends", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok || data.ok === false) throw new Error(data.error || "درخواست ناموفق بود.");
    return data;
  };

  const createBackend = async () => {
    if (!name.trim()) return;
    try {
      const data = await backendRequest({ action: "create", name: name.trim() });
      if (!isBackend(data.backend)) throw new Error("پاسخ سرور برای فضای جدید معتبر نیست.");
      setItems((previous) => [data.backend, ...previous.filter((item) => item.id !== data.backend.id)]);
      setActive(data.backend.id);
      setName("");
      setKeys([]);
      setNewSecret("");
      setBackendError("");
    } catch (error) {
      setBackendError(error instanceof Error ? error.message : "ساخت فضای پروژه ناموفق بود.");
    }
  };

  const renameBackend = async () => {
    if (!current) return;
    const nextName = window.prompt("نام جدید فضای پروژه:", current.name)?.trim();
    if (!nextName || nextName === current.name) return;
    try {
      const data = await backendRequest({ action: "rename", id: current.id, name: nextName });
      if (!isBackend(data.backend)) throw new Error("پاسخ سرور برای تغییر نام معتبر نیست.");
      setItems((previous) => previous.map((item) => item.id === current.id ? data.backend : item));
    } catch (error) {
      setBackendError(error instanceof Error ? error.message : "تغییر نام ناموفق بود.");
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("این فضای پروژه و تمام کلیدهای API فعال آن حذف و غیرفعال شوند؟")) return;
    try {
      await backendRequest({ action: "delete", id });
      const next = items.filter((item) => item.id !== id);
      setItems(next);
      setKeys([]);
      setNewSecret("");
      if (active === id) setActive(next[0]?.id || "");
    } catch (error) {
      setBackendError(error instanceof Error ? error.message : "حذف فضای پروژه ناموفق بود.");
    }
  };

  const keyRequest = async (action: "list" | "create" | "revoke", extra: Record<string, string> = {}) => {
    if (!current) return null;
    const response = await fetch("/_api/central/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, appId: current.id, ...extra }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "خطا در مدیریت کلید");
    return data;
  };

  useEffect(() => {
    if (!current || authState.type !== "authenticated") {
      setKeys([]);
      return;
    }
    let alive = true;
    setKeyError("");
    keyRequest("list")
      .then((data) => { if (alive) setKeys(data?.keys || []); })
      .catch((error) => { if (alive) setKeyError(error instanceof Error ? error.message : "دریافت کلیدها ناموفق بود."); });
    return () => { alive = false; };
  }, [current?.id, authState.type]);

  const createKey = async () => {
    if (!current || keyBusy) return;
    setKeyBusy(true);
    setKeyError("");
    setNewSecret("");
    try {
      const data = await keyRequest("create", { name: keyName });
      setKeys((previous) => [data.key, ...previous]);
      setNewSecret(data.secret);
      setKeyName("");
    } catch (error) {
      setKeyError(error instanceof Error ? error.message : "ساخت کلید ناموفق بود.");
    } finally {
      setKeyBusy(false);
    }
  };

  const revokeKey = async (id: string) => {
    if (!current || !window.confirm("این کلید فوراً غیرفعال شود؟")) return;
    try {
      await keyRequest("revoke", { id });
      setKeys((previous) => previous.map((key) => key.id === id ? { ...key, active: false } : key));
    } catch (error) {
      setKeyError(error instanceof Error ? error.message : "لغو کلید ناموفق بود.");
    }
  };

  if (authState.type !== "authenticated") {
    return <main className={styles.page} dir="rtl"><div className={styles.loading}>در حال بررسی ورود به حساب Floot…</div></main>;
  }

  return <main className={styles.page} dir="rtl">
    <header className={styles.topbar}>
      <div className={styles.brand}><div className={styles.brandMark}>H</div><div><strong>Hossein Central</strong><span>زیرساخت مرکزی سرویس‌های آنلاین</span></div></div>
      <div className={styles.status}><i className={health === "ok" ? styles.online : ""}/>{health === "ok" ? "سرور سالم" : health === "checking" ? "در حال بررسی" : health === "error" ? "خطای سرور" : "وضعیت سرور بررسی‌نشده"}</div>
    </header>

    <section className={styles.hero}>
      <div><div className={styles.eyebrow}>CENTRAL PLATFORM / CONTROL PLANE</div><h1>یک هسته؛ <em>تمام سرویس‌ها</em></h1><p>برای هر بازی یا اپلیکیشن یک فضای مستقل بساز. اطلاعات و کلیدها در دیتابیس مرکزی Floot ذخیره می‌شوند و با حساب تو همگام می‌مانند.</p></div>
      <div className={styles.heroActions}><Button onClick={checkHealth} variant="outline">↻ بررسی سلامت</Button><Button onClick={() => navigate("/chat")}>باز کردن چت زنده ↗</Button></div>
    </section>

    <section className={styles.stats}>
      <div className={styles.stat}><span>فضاهای پروژه در حساب</span><strong>{items.length.toLocaleString("fa-IR")}</strong></div>
      <div className={styles.stat}><span>اتصال بلادرنگ</span><strong>{realtime === "connected" ? "متصل" : realtime === "connecting" ? "در حال اتصال" : "قطع"}</strong></div>
      <div className={styles.stat}><span>کاربران آنلاین در لابی</span><strong>{online.toLocaleString("fa-IR")}</strong></div>
    </section>

    <section className={styles.grid}>
      <div className={styles.panel}>
        <div className={styles.panelHead}><div><span className={styles.kicker}>PROJECT SPACES</span><h2>فضاهای مستقل</h2></div><span className={styles.count}>{items.length} مورد</span></div>
        <div className={styles.createRow}><Input value={name} onChange={(event) => setName(event.target.value)} placeholder="نام پروژه؛ مثلاً بازی جنگجو" onKeyDown={(event) => event.key === "Enter" && void createBackend()} /><Button onClick={createBackend} disabled={!name.trim()}>＋ ساخت فضا</Button></div>
        {loadingBackends ? <div className={styles.emptySmall}>در حال دریافت فضاهای ذخیره‌شده…</div> : items.length === 0 ? <div className={styles.empty}><div>⌘</div><strong>هنوز فضایی نساخته‌ای</strong><span>برای هر بازی یا اپلیکیشن یک شناسه مستقل بساز.</span></div> : <div className={styles.list}>{items.map((item) => <button key={item.id} className={`${styles.backend} ${current?.id === item.id ? styles.selected : ""}`} onClick={() => { setActive(item.id); setNewSecret(""); }}><span className={styles.backendIcon}>⌁</span><span className={styles.backendInfo}><b>{item.name}</b><small dir="ltr">{item.id}</small></span><span className={styles.backendArrow}>›</span></button>)}</div>}
        {backendError && <p className={styles.keyError}>{backendError}</p>}
      </div>

      <div className={styles.panel}>
        <div className={styles.panelHead}><div><span className={styles.kicker}>CONNECTION DETAILS</span><h2>اطلاعات اتصال</h2></div><span className={styles.liveTag}>API READY</span></div>
        {current ? <>
          <div className={styles.selectedName}><span>فضای انتخاب‌شده</span><strong>{current.name}</strong></div>
          <label className={styles.fieldLabel}>شناسه مستقل پروژه (appId)</label>
          <div className={styles.copyField} dir="ltr"><code>{current.id}</code><Button size="sm" variant="secondary" onClick={() => copy(current.id,"id")}>{copied === "id" ? "کپی شد ✓" : "کپی"}</Button></div>
          <label className={styles.fieldLabel}>آدرس API</label>
          <div className={styles.copyField} dir="ltr"><code>{apiUrl}</code><Button size="sm" variant="secondary" onClick={() => copy(apiUrl,"url")}>{copied === "url" ? "کپی شد ✓" : "کپی"}</Button></div>
          <div className={styles.note}>هر فضا کلید دسترسی مستقل دارد. آدرس سرویس روی میزبانی مدیریت‌شده Floot است؛ IP ثابت و اختصاصی برای این پروژه اعلام نشده، پس از همین آدرس API استفاده کن.</div>
          <div className={styles.backendActions}>
            <Button size="sm" variant="outline" onClick={renameBackend}>ویرایش نام</Button>
            <Button size="sm" variant="destructive" onClick={() => void remove(current.id)}>حذف فضا و لغو کلیدها</Button>
          </div>
        </> : <div className={styles.emptySmall}>یک فضای جدید بساز تا شناسه و آدرس اتصال نمایش داده شود.</div>}
      </div>
    </section>

    <section className={styles.panel + " " + styles.keysPanel}>
      <div className={styles.panelHead}><div><span className={styles.kicker}>ACCESS CONTROL</span><h2>کلیدهای API پروژه</h2></div><span className={styles.liveTag}>BEARER AUTH</span></div>
      {!current ? <div className={styles.emptySmall}>ابتدا یک فضای پروژه بساز.</div> : <>
        <div className={styles.createRow}><Input value={keyName} onChange={(event) => setKeyName(event.target.value)} placeholder="نام کلید؛ مثلاً Android Game Client"/><Button onClick={createKey} disabled={keyBusy}>{keyBusy ? "در حال ساخت…" : "＋ ساخت کلید"}</Button></div>
        {newSecret && <div className={styles.secretBox}><b>کلید جدید — فقط همین بار نمایش داده می‌شود</b><div className={styles.copyField} dir="ltr"><code>{newSecret}</code><Button size="sm" onClick={() => copy(newSecret,"secret")}>{copied === "secret" ? "کپی شد ✓" : "کپی کلید"}</Button></div><span>این مقدار را در تنظیمات امن برنامه نگه‌دار. اگر گم شود، باید کلید تازه بسازی.</span></div>}
        {keyError && <p className={styles.keyError}>{keyError}</p>}
        <div className={styles.keyList}>{keys.length === 0 ? <div className={styles.emptySmall}>برای این پروژه هنوز کلیدی ساخته نشده.</div> : keys.map((key) => <div className={styles.keyRow} key={key.id}><div><b>{key.name}</b><code dir="ltr">{key.prefix}••••••••••</code><small>{new Date(key.createdAt).toLocaleDateString("fa-IR")}</small></div><span className={key.active ? styles.activeKey : styles.revokedKey}>{key.active ? "فعال" : "لغوشده"}</span>{key.active && <Button size="sm" variant="destructive" onClick={() => revokeKey(key.id)}>لغو</Button>}</div>)}</div>
      </>}
    </section>

    <section className={styles.panel + " " + styles.docs}>
      <div className={styles.panelHead}><div><span className={styles.kicker}>LIVE SERVICES</span><h2>ماژول‌های هسته</h2></div><span className={styles.count}>REALTIME ENABLED</span></div>
      <div className={styles.moduleGrid}>
        <button onClick={() => navigate("/chat")}><b>◉ پیام‌رسان زنده</b><span>اتاق گفتگو، پیام فوری و حضور اعضا</span></button>
        <div><b>⌁ ارتباط بلادرنگ</b><span>کانال‌ها، حضور آنلاین و رویدادها</span></div>
        <div><b>▦ ذخیره‌سازی مرکزی</b><span>داده JSON و انتقال گروهی HTTP با کلید مستقل</span></div>
        <div><b>♙ حساب کاربری</b><span>ورود Floot OAuth و جداسازی داده بر اساس حساب</span></div>
        <div><b>♧ اعلان‌ها</b><span>زیرساخت اعلان‌های وب و موبایل</span></div>
        <div><b>⌘ بازی‌های چندنفره</b><span>اتاق و همگام‌سازی رویداد؛ بازی‌های سریع به سرور اختصاصی نیاز دارند</span></div>
      </div>
      <div className={styles.warning}><b>امنیت</b><span>کلید API به‌صورت هش‌شده ذخیره می‌شود و امکان لغو فوری دارد. کلید داخل APK عمومی قابل استخراج است؛ برای داده‌های حساس، از سرور واسط استفاده کن.</span></div>
      <div className={styles.accountRow}><span>حساب متصل: <b dir="ltr">{authState.user.email}</b></span><Button size="sm" variant="outline" onClick={() => void logout()}>خروج از حساب</Button></div>
    </section>
    <footer className={styles.footer}>HOSSEIN CENTRAL PLATFORM <span>·</span> FLOOT MANAGED BACKEND</footer>
  </main>;
}
