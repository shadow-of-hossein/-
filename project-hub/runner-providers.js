(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.HotEditRunnerProviders = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function buildRunnerOptions(owner, repo, branch, projectPath, entryPath) {
    const base = `https://github.com/${owner}/${repo}/tree/${branch}/${projectPath}`;
    const options = [
      { id: "stackblitz", label: "StackBlitz", kind: "full", url: `https://stackblitz.com/github/${owner}/${repo}/tree/${branch}/${projectPath}`, detail: "اجرای پروژه در محیط مرورگری؛ پوشه همین پروژه مستقیماً باز می‌شود." },
      { id: "replit", label: "Replit", kind: "full", url: `https://replit.com/github.com/${owner}/${repo}`, detail: "محیط اجرای جایگزین؛ کل مخزن وارد می‌شود و باید پوشه پروژه را انتخاب کنی." },
      { id: "github", label: "سورس GitHub", kind: "source", url: base, detail: "اگر محیط‌های اجرا در دسترس نبودند، سورس پروژه را مستقیم باز کن." }
    ];
    if (entryPath) options.splice(1, 0, {
      id: "static", label: "Static Preview", kind: "static",
      url: `https://raw.githack.com/${owner}/${repo}/${branch}/${entryPath}`,
      detail: "پیش‌نمایش مستقیم HTML؛ مناسب پروژه‌های استاتیک."
    });
    return options;
  }
  return { buildRunnerOptions };
});
