
((): void => {
  const Utils: WBUtilsAPI = {
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    escapeHtml: (s) =>
      (s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" } as any)[m]),
    normalizeSpaces: (s) => (s || "").replace(/\s+/g, " ").trim(),
    normTags: (str) =>
      (str || "")
        .split(",")
        .map((s) => Utils.normalizeSpaces(s))
        .filter(Boolean)
        .filter((v, i, a) => a.indexOf(v) === i),
    download: (filename, text) => {
      const blob = new Blob([text], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      URL.revokeObjectURL(a.href);
    },
    fileToBase64: (file) =>
      new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error ?? new Error("FileReader error"));
        reader.readAsDataURL(file);
      }),
    roundRect: (ctx, x, y, w, h, r) => {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    },
    uid: () => `n_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`,
  };

  window.WB = window.WB || {};
  window.WB.Utils = Utils;
})();
