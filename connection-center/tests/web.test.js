import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../web/', import.meta.url);
const [html, app] = await Promise.all([
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('app.js', root), 'utf8')
]);

test('entry page asks for an email before continuing', () => {
  assert.match(html, /id="email-entry"/);
  assert.match(html, /id="account-email"/);
  assert.match(html, /type="email"/);
  assert.match(html, /required/);
  assert.match(html, /id="continue-to-floot"/);
});

test('entry page does not ask visitors for API URLs or administrator passwords', () => {
  assert.doesNotMatch(html, /id="api-url"/);
  assert.doesNotMatch(html, /id="admin-password"/);
  assert.doesNotMatch(app, /admin\/session/);
  assert.doesNotMatch(app, /cc-admin-session/);
});

test('email is normalized and passed to Floot in a URL fragment', () => {
  assert.match(app, /trim\(\)\.toLowerCase\(\)/);
  assert.match(app, /https:\/\/serverapi88886\.floot\.app\/login/);
  assert.match(app, /url\.hash\s*=/);
  assert.match(app, /window\.location\.assign/);
  assert.doesNotMatch(app, /searchParams\.set\(["']email/);
});

test('gateway explains that the verified Floot account must match the entered email', () => {
  assert.match(html, /ایمیل حساب Floot/);
  assert.match(html, /همان ایمیل/);
  assert.match(html, /ورود امن/);
});
