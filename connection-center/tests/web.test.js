import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../web/', import.meta.url);
const [html, app] = await Promise.all([
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('app.js', root), 'utf8')
]);

test('dashboard requires an API URL and administrator sign-in', () => {
  for (const id of ['connect-form', 'api-url', 'admin-password', 'connection-status', 'connection-indicator']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(app, /\/_api\/central\/admin\/session/);
  assert.match(app, /sessionStorage\.setItem\("cc-admin-session"/);
});

test('app management uses the authenticated Central API', () => {
  assert.match(app, /\/_api\/central\/admin\/apps/);
  assert.match(app, /method: "PATCH"/);
  assert.match(app, /method: "DELETE"/);
  assert.match(app, /method: "POST"/);
  assert.match(app, /Authorization|authorization/);
});

test('app category is sent to the server and used for filtering', () => {
  assert.match(app, /JSON\.stringify\(\{ name, type \}\)/);
  assert.match(app, /activeFilter === "all" \|\| item\.type === activeFilter/);
  assert.match(app, /labels\[activeFilter\] \|\| labels\.all/);
});

test('new API key is shown in a one-time dialog and excluded from exports', () => {
  assert.match(html, /id="key-dialog"/);
  assert.match(html, /id="new-api-key"/);
  assert.match(app, /data\.apiKey/);
  assert.match(app, /items\.map\(\(\{ id, name, createdAt \}\)/);
  assert.match(app, /کلیدها در فایل نیستند/);
});
