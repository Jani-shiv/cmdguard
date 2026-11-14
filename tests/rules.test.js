'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');

const engine = require('../src/engine.js');
const { loadRuleFiles, buildBundle, BUNDLE_PATH } = require('../scripts/build-rules.js');

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;
const ALLOWED_FLAGS = /^[ims]*$/;
const REQUIRED = ['id', 'title', 'severity', 'category', 'pattern', 'explain', 'examples'];

const files = loadRuleFiles();
const seenIds = new Set();

for (const { file, category, rules } of files) {
  test(`${file}: is a non-empty array`, () => {
    assert.ok(Array.isArray(rules) && rules.length > 0);
  });

  for (const rule of rules) {
    test(`${rule.id}: schema`, () => {
      for (const key of REQUIRED) {
        assert.ok(rule[key] !== undefined && rule[key] !== '', `missing "${key}"`);
      }
      assert.match(rule.id, ID_RE, 'id must be lowercase-with-dashes');
      assert.ok(rule.id.startsWith(category + '-'), `id must start with "${category}-"`);
      assert.equal(rule.category, category, 'category must match the file name');
      assert.ok(!seenIds.has(rule.id), 'duplicate id');
      seenIds.add(rule.id);
      assert.ok(engine.SEVERITIES.includes(rule.severity), 'bad severity');
      assert.match(rule.flags || '', ALLOWED_FLAGS, 'flags may only contain i, m, s');
      assert.ok(['line', 'block', undefined].includes(rule.scope), 'scope must be line or block');
      assert.ok(rule.title.length <= 70, 'title too long (max 70)');
      assert.ok(rule.explain.length <= 220, 'explain too long (max 220)');
      assert.ok(Array.isArray(rule.examples.match) && rule.examples.match.length >= 2, 'need at least 2 match examples');
      assert.ok(Array.isArray(rule.examples.safe) && rule.examples.safe.length >= 2, 'need at least 2 safe examples');
      assert.doesNotThrow(() => new RegExp(rule.pattern, rule.flags || ''), 'pattern must compile');
    });

    test(`${rule.id}: examples behave`, () => {
      const [compiled] = engine.compileRules([rule]);
      assert.ok(compiled, 'rule failed to compile');
      for (const text of rule.examples.match) {
        assert.ok(engine.scan(text, [compiled]).length === 1, `should MATCH: ${JSON.stringify(text)}`);
      }
      for (const text of rule.examples.safe) {
        assert.ok(engine.scan(text, [compiled]).length === 0, `should NOT match: ${JSON.stringify(text)}`);
      }
    });

    test(`${rule.id}: fast on adversarial input (ReDoS guard)`, () => {
      const [compiled] = engine.compileRules([rule]);
      const inputs = [
        'a '.repeat(5000),
        '-'.repeat(5000),
        'rm -rf '.repeat(600),
        ('curl ' + 'x'.repeat(100) + ' ').repeat(50),
        '$'.repeat(5000),
        ' '.repeat(5000) + 'x',
      ];
      for (const input of inputs) {
        const start = process.hrtime.bigint();
        engine.scan(input, [compiled]);
        const ms = Number(process.hrtime.bigint() - start) / 1e6;
        assert.ok(ms < 100, `took ${ms.toFixed(1)}ms; the pattern may be vulnerable to catastrophic backtracking`);
      }
    });
  }
}

test('bundle: src/rules.bundle.js is up to date (run `npm run build`)', () => {
  assert.equal(fs.readFileSync(BUNDLE_PATH, 'utf8'), buildBundle());
});
