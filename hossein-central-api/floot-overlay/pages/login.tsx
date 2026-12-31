import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Input } from "../components/Input";
import { OAuthButtonGroup } from "../components/OAuthButtonGroup";
import { useAuth } from "../helpers/useAuth";
import { oauthEmail } from "../helpers/oauthEmail";
import styles from "./login.module.css";

export default function LoginPage() {
  const { authState, logout } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(() => {
    if (typeof window === "undefined") return "";
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    const value = fragment.get("email") || "";
    if (value) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    return value;
  });
  const [emailError, setEmailError] = useState("");
  const [mismatchHandled, setMismatchHandled] = useState(false);
  const normalizedEmail = oauthEmail.normalize(email);
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);

  useEffect(() => {
    if (authState.type !== "authenticated") return;
    if (normalizedEmail && !oauthEmail.matches(normalizedEmail, authState.user.email)) {
      if (!mismatchHandled) {
        setMismatchHandled(true);
        void logout().then(() => {
          setEmailError("حساب Floot واردشده با ایمیل انتخابی یکسان نیست. با همان ایمیل وارد شو.");
        });
      }
      return;
    }
    navigate("/", { replace: true });
  }, [authState, normalizedEmail, mismatchHandled, logout, navigate]);

  return (
    <main className={styles.page} dir="rtl">
      <section className={styles.card}>
        <div className={styles.logo}>H</div>
        <div className={styles.eyebrow}>HOSSEIN CENTRAL PLATFORM</div>
        <h1>اتصال به حساب Floot</h1>
        <p>ابتدا ایمیل حساب Floot را وارد کن. در مرحله بعد، خود Floot هویت حساب را تأیید می‌کند.</p>

        <label className={styles.emailLabel} htmlFor="floot-email">ایمیل حساب Floot</label>
        <Input
          id="floot-email"
          className={styles.emailInput}
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailError("");
            setMismatchHandled(false);
          }}
          placeholder="name@example.com"
          autoComplete="email"
          inputMode="email"
          dir="ltr"
          maxLength={254}
          required
        />
        {emailError && <p className={styles.error} role="alert">{emailError}</p>}

        <OAuthButtonGroup email={normalizedEmail} disabled={!validEmail} />
        <div className={styles.foot}>
          ورود امن با حساب Floot انجام می‌شود؛ ایمیل واردشده باید با حساب انتخاب‌شده یکی باشد.
        </div>
      </section>
    </main>
  );
}
