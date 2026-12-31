const test = require("node:test");
const assert = require("node:assert/strict");
const { buildRunnerOptions } = require("./runner-providers.js");

test("StackBlitz targets the exact project subfolder", () => {
  const options = buildRunnerOptions("shadow-of-hossein", "-", "main", "my-game", "my-game/index.html");
  assert.equal(options.find(x => x.id === "stackblitz").url, "https://stackblitz.com/github/shadow-of-hossein/-/tree/main/my-game");
});

test("static HTML fallback appears only when an HTML entry exists", () => {
  const withHtml = buildRunnerOptions("owner", "repo", "main", "site", "site/index.html");
  const withoutHtml = buildRunnerOptions("owner", "repo", "main", "service", null);
  assert.match(withHtml.find(x => x.id === "static").url, /raw\\.githack\\.com\\/owner\\/repo\\/main\\/site\\/index\\.html$/);
  assert.equal(withoutHtml.some(x => x.id === "static"), false);
});

test("Replit import is clearly scoped to the monorepo root", () => {
  const replit = buildRunnerOptions("owner", "repo", "main", "nested/app", null).find(x => x.id === "replit");
  assert.equal(replit.url, "https://replit.com/github.com/owner/repo");
  assert.match(replit.detail, /کل مخزن/);
});
