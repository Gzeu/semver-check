/* Public facade — one import for CLI, tests and browser workbench. */
import { TOOL, VERSION, RULES, SEVERITY_WEIGHT, scoreReport, rulesFromFindings } from './rules.js';
import { analyze, normalizeInput, checksum, ingest, analyzeDocument } from './engine.js';
import { formatText, formatJson, formatMarkdown, formatSarif, compareReports } from './report.js';

export { TOOL, VERSION, RULES, SEVERITY_WEIGHT, scoreReport, rulesFromFindings };
export { analyze, normalizeInput, checksum, ingest, analyzeDocument };
export { formatText, formatJson, formatMarkdown, formatSarif, compareReports };

/**
 * Executes the full analysis pipeline with deterministic input handling.
 * @param {string|Buffer} raw - The input content to analyze.
 * @param {Object} opts - Configuration options (e.g., strict, baseline).
 * @returns {Promise<Object>} The structured analysis report.
 * @throws {Error} If input exceeds safety limits or is malformed.
 */
export async function runPipeline(raw, opts = {}) {
  if (!raw) {
    throw new Error('Input content is required for pipeline execution.');
  }

  // Explicit input limit to prevent ReDoS or memory exhaustion in local-first context
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB
  const size = raw.length;
  if (size > MAX_SIZE) {
    throw new Error(`Input size ${size} exceeds maximum limit of ${MAX_SIZE} bytes.`);
  }

  return analyzeDocument(raw, opts);
}
