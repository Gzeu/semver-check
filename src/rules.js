/* Declarative rule registry and severity scoring. Pure, no I/O. */
export const TOOL = "semver-check";
export const VERSION = "1.0.0";
export const SEVERITY_WEIGHT = { high: 25, warn: 10, info: 2 };
export const RULES = [
  {
    "id": "MAJOR_WITHOUT_BREAKING",
    "level": "info",
    "message": "Major bump to 2.0.0 has no BREAKING note",
    "fix": "Review line 3 and align it with the documented MAJOR_WITHOUT_BREAKING rule."
  },
  {
    "id": "VERSION_REGRESSION",
    "level": "warn",
    "message": "1.4.0 follows higher version 2.0.0",
    "fix": "Review line 4 and align it with the documented VERSION_REGRESSION rule."
  },
  {
    "id": "DUPLICATE_VERSION",
    "level": "high",
    "message": "Version 1.3.0 appears twice",
    "fix": "Review line 5 and align it with the documented DUPLICATE_VERSION rule."
  },
  {
    "id": "INVALID_VERSION",
    "level": "high",
    "message": "'not-a-version' is not valid semver",
    "fix": "Review line 6 and align it with the documented INVALID_VERSION rule."
  }
];

export function scoreReport(report){
  const items = Array.isArray(report && report.items) ? report.items : [];
  const counts = { high: 0, warn: 0, info: 0 };
  let penalty = 0;
  items.forEach(function(f){
    const level = Object.prototype.hasOwnProperty.call(SEVERITY_WEIGHT, f.level) ? f.level : 'info';
    counts[level] += 1;
    penalty += SEVERITY_WEIGHT[level];
  });
  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'E';
  return { score: score, grade: grade, counts: counts };
}

export function rulesFromFindings(report){
  const byId = {}; RULES.forEach(function(r){ byId[r.id] = r; });
  const used = {};
  (report && report.items || []).forEach(function(f){ used[f.id || 'RULE'] = true; });
  return Object.keys(used).map(function(id){ return byId[id] || { id: id, level: 'info', message: id, fix: 'Inspect the documented input contract.' }; });
}
