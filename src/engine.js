/* Deterministic ingest -> normalize -> analyze -> score pipeline. Pure ESM. */
import { TOOL, VERSION, scoreReport, rulesFromFindings } from './rules.js';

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

export function normalizeInput(raw, opts){
  let text = String(raw == null ? '' : raw).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const maxLines = Math.max(1, Number(opts && opts.maxLines) || 100000);
  const lines = text.split('\n');
  const truncated = lines.length > maxLines;
  return { text: truncated ? lines.slice(0, maxLines).join('\n') : text, truncated: truncated };
}

export function checksum(text){
  let h = 2166136261;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function ingest(raw, opts){
  const norm = normalizeInput(raw, opts);
  const bytes = new TextEncoder().encode(norm.text).length;
  return { text: norm.text, bytes: bytes, lines: norm.text ? norm.text.split('\n').length : 0, checksum: checksum(norm.text), truncated: norm.truncated };
}

export function analyzeDocument(raw, opts){
  const input = ingest(raw, opts);
  const parsed = analyze(input.text, opts) || { summary: '', metrics: {}, items: [] };
  const sc = scoreReport(parsed);
  const items = Array.isArray(parsed.items) ? parsed.items : [];
  return {
    tool: TOOL,
    version: VERSION,
    summary: parsed.summary || '',
    metrics: Object.assign({}, parsed.metrics || {}, {
      bytes: input.bytes, lines: input.lines, checksum: input.checksum,
      findings: items.length, score: sc.score, grade: sc.grade,
      high: sc.counts.high, warn: sc.counts.warn, info: sc.counts.info
    }),
    score: sc.score,
    grade: sc.grade,
    counts: sc.counts,
    items: items,
    rules: rulesFromFindings(parsed)
  };
}
