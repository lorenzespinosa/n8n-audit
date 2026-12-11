// Example policy for one exported file. No workflow nodes are executed.
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { collect } from '../src/collect.js';
import { scoreWorkflow } from '../src/score.js';

const sample = fileURLToPath(new URL('../test/fixtures/03-no-error-handling.json', import.meta.url));
const label = value => String(value).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ');

try {
  const [path = sample, ...extra] = process.argv.slice(2);
  if (extra.length || !statSync(path).isFile()) throw new Error('Expected one file');
  const { entries } = collect(path);
  const { workflow } = entries[0];
  const { score, categories } = scoreWorkflow(workflow);
  const errors = categories.find(category => category.id === 'error-handling');
  const pass = workflow.nodes.length > 0 && score >= 70 && errors.score === errors.max;
  console.log(`${pass ? 'PASS' : 'HOLD'} | Overall ${score}/100 | Error handling ${errors.score}/${errors.max}`);
  if (!workflow.nodes.length) console.log('No steps to check.');
  if (score < 70) console.log('Overall score below 70. Review the full report.');
  for (const finding of errors.findings) {
    console.log(`- ${label(finding.node || 'Workflow')}: ${label(finding.detail)}.`);
  }
  console.log('Static check only. Test a failure and confirm who receives the alert.');
  process.exitCode = pass ? 0 : 1;
} catch {
  console.error('Usage: node examples/release-check.js [workflow.json]. Supply one readable n8n export.');
  process.exitCode = 2;
}
