import { analyze, formatText, formatJson } from '../src/core.js';
const input = document.getElementById('input'), output = document.getElementById('output');
let last = null;
function render() { last = analyze(input.value || ''); output.textContent = formatText(last); }
input.addEventListener('input', render);
document.getElementById('clearBtn').onclick = () => { input.value = ''; render(); };
document.getElementById('exampleBtn').onclick = () => { input.value = "v1.2.0\nv1.3.0\nv2.0.0\nv1.4.0\nv1.3.0\nnot-a-version\n"; render(); };
document.getElementById('loadBtn').onclick = () => document.getElementById('fileInput').click();
document.getElementById('fileInput').onchange = async (e) => { input.value = await e.target.files[0].text(); render(); };
document.getElementById('formatBtn').onclick = async () => { await navigator.clipboard.writeText(formatJson(last)); };
document.getElementById('downloadBtn').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([formatJson(last)], { type: 'application/json' }));
  a.download = 'semver-check-report.json'; a.click();
};
