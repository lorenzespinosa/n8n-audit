import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const pkg = JSON.parse(read('package.json'));

test('the package has its own name and is published publicly', () => {
  // The plain name n8n-audit belongs to an unrelated npm package.
  assert.equal(pkg.name, '@lorenzespinosa/n8n-audit');
  // A scoped package is private unless this says otherwise.
  assert.equal(pkg.publishConfig?.access, 'public');
  assert.deepEqual(Object.keys(pkg.bin), ['n8n-audit']);
});

test('the changelog has an entry for the package version', () => {
  assert.ok(read('CHANGELOG.md').includes(`## [${pkg.version}] - `));
});

test('the docs install the package by its real name', () => {
  assert.ok(read('README.md').includes(`npm install -g ${pkg.name}`));
  for (const file of ['README.md', 'skill/SKILL.md']) {
    assert.ok(read(file).includes(`npx ${pkg.name} `), file);
    assert.doesNotMatch(read(file), /npx n8n-audit|npm install (-g|--save-dev) n8n-audit/, file);
  }
});
