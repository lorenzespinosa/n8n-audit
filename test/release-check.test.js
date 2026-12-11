import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { FIXTURES_DIR } from './helpers.js';

const script = fileURLToPath(new URL('../examples/release-check.js', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

test('the sample catches missing error handling even with a passing total', () => {
  const result = run();
  assert.match(result.stdout, /HOLD.*80\/100.*0\/20/);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Call payments API/);
});

test('a clean workflow meets the sample policy', () => {
  const result = run(join(FIXTURES_DIR, '01-clean-crm-sync.json'));
  assert.equal(result.status, 0);
  assert.match(result.stdout, /PASS.*100\/100.*20\/20/);
});

test('bad input is not a policy result', () => {
  for (const args of [['not-found.json'], [FIXTURES_DIR], ['a', 'b'], [join(FIXTURES_DIR, '11-broken.json')]]) {
    const result = run(...args);
    assert.equal(result.status, 2);
    assert.equal(result.stdout, '');
  }
});
