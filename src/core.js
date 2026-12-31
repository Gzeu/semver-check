export const analyze = function(raw) {
      const re = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/;
      const items = [], seen = new Set();
      let prev = null, valid = 0;
      const lines = String(raw || "").split(/\r?\n/);
      lines.forEach((line, idx) => {
        const s = line.trim().replace(/^#+\s*/, "").split(/\s+/)[0];
        if (!s) return;
        const m = s.match(re), where = "line " + (idx + 1);
        if (!m) { items.push({id:"INVALID_VERSION", level:"high", where, message:"'" + s + "' is not valid semver"}); return; }
        valid++;
        const v = [Number(m[1]), Number(m[2]), Number(m[3])];
        const key = v.join(".") + (m[4] ? "-" + m[4] : "");
        if (seen.has(key)) items.push({id:"DUPLICATE_VERSION", level:"high", where, message:"Version " + key + " appears twice"});
        seen.add(key);
        if (prev && (v[0] < prev[0] || (v[0] === prev[0] && v[1] < prev[1]))) items.push({id:"VERSION_REGRESSION", level:"warn", where, message:key + " follows higher version " + prev.join(".")});
        if (prev && v[0] > prev[0] && !/breaking/i.test(String(raw || ""))) items.push({id:"MAJOR_WITHOUT_BREAKING", level:"info", where, message:"Major bump to " + key + " has no BREAKING note"});
        prev = v;
      });
      return {
        tool: "semver-check",
        summary: "Validated " + valid + " semantic versions and found " + items.length + " findings.",
        metrics: {lines:lines.length, valid, findings:items.length},
        items
      };
    };
export function formatText(r){
  const lines = ["=== Semver Check ===", r.summary || "", ""];
  if (r.metrics) lines.push("Metrics: " + Object.entries(r.metrics).filter(([,v]) => typeof v !== "object").map(([k,v]) => k + "=" + v).join(", "));
  const items = Array.isArray(r.items) ? r.items : [];
  lines.push("", "Findings (" + items.length + "):");
  items.forEach((f, i) => lines.push((i + 1) + "). [" + (f.level || "info") + "] " + (f.where || "-") + " " + (f.id || "") + ": " + (f.message || "")));
  return lines.join("\n");
}
export function formatJson(r){ return JSON.stringify(r, null, 2); }
