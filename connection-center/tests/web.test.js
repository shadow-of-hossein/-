import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../web/', import.meta.url);
const [html, app] = await Promise.all([
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('app.js', root), 'utf8')
]);

test('management controls exist and are wired in the client', () => {
  for (const id of ['record-search', 'export-backup', 'import-backup', 'backup-file', 'visible-count', 'count-all']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  for (const id of ['record-search', 'export-backup', 'import-backup', 'backup-file']) {
    assert.ok(app.includes("$('" + id + "')"), 'missing handler for ' + id);
  }
});

test('all category is the default filter and is handled as a real category', () => {
  assert.match(app, /let activeFilter = 'all'/);
  assert.match(app, /activeFilter === 'all' \|\| item\.type === activeFilter/);
  assert.match(app, /labels\[activeFilter\] \|\| labels\.all/);
});

test('backup import validates schema and file size before replacing data', () => {
  assert.match(app, /file\.size > 2 \* 1024 \* 1024/);
  assert.match(app, /parsed\?\.schemaVersion !== 1/);
  assert.match(app, /confirm\('اطلاعات فعلی/);
});
