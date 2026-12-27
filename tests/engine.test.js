'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const engine = require('../src/engine.js');
const { loadRuleFiles } = require('../scripts/build-rules.js');

const allRules = engine.compileRules(loadRuleFiles().flatMap((f) => f.rules));
const ids = (text, opts) => engine.scan(text, allRules, opts).map((f) => f.id);

test('toLogicalLines joins backslash continuations', () => {
  const lines = engine.toLogicalLines('docker run \\\n  --privileged \\\n  ubuntu');
  assert.deepEqual(lines, ['docker run --privileged ubuntu']);
});

test('toLogicalLines strips prompts and ignores comments and blanks', () => {
  const lines = engine.toLogicalLines('# install\n\n$ ls -la\nPS C:\\Users\\me> Get-Process\n-- sql comment\n// js comment');
  assert.deepEqual(lines, ['ls -la', 'Get-Process']);
});

test('comments mentioning dangerous commands are not flagged', () => {
  assert.deepEqual(ids('# never run rm -rf / on a server\nls -la'), []);
});

test('prompt prefix does not hide a dangerous command', () => {
  assert.ok(ids('$ sudo rm -rf /').includes('linux-rm-rf-root'));
});

test('multi-line commands are detected after joining', () => {
  assert.ok(ids('docker run \\\n  -v /var/run/docker.sock:/var/run/docker.sock \\\n  alpine').includes('docker-socket-mount'));
});

test('findings are sorted by severity, highest first', () => {
  const found = engine.scan('git push --force\nsudo rm -rf /', allRules);
  assert.equal(found[0].severity, 'critical');
  assert.equal(engine.highestSeverity(found), 'critical');
});

test('minSeverity filters out lower findings', () => {
  const text = 'curl -k https://example.com';
  assert.deepEqual(ids(text, { minSeverity: 'medium' }), []);
  assert.deepEqual(ids(text, { minSeverity: 'low' }), ['network-insecure-tls']);
});

test('each rule is reported once even if several lines match', () => {
  const found = ids('git push -f\ngit push --force origin main');
  assert.equal(found.filter((id) => id === 'git-force-push').length, 1);
});

test('block-scope SQL rules understand multi-line statements', () => {
  assert.deepEqual(ids('DELETE FROM users\nWHERE id = 1;'), []);
  assert.ok(ids('DELETE FROM users;').includes('database-delete-without-where'));
  assert.deepEqual(ids("UPDATE users\nSET role = 'admin'\nWHERE id = 1;"), []);
});

test('empty and non-string input is safe', () => {
  assert.deepEqual(engine.scan('', allRules), []);
  assert.deepEqual(engine.scan(null, allRules), []);
  assert.deepEqual(engine.scan(undefined, allRules), []);
});

test('invalid rule patterns are skipped, not thrown', () => {
  const warn = console.warn;
  console.warn = () => {};
  try {
    const compiled = engine.compileRules([{ id: 'x-bad', pattern: '(' }]);
    assert.equal(compiled.length, 0);
  } finally {
    console.warn = warn;
  }
});

test('typical safe developer snippets produce no findings', () => {
  const safe = [
    'npm install\nnpm run build\nnpm test',
    'git add .\ngit commit -m "fix"\ngit push origin main',
    'docker build -t app .\ndocker run -p 8080:80 app',
    'kubectl get pods -n dev\nkubectl apply -f deployment.yaml',
    'SELECT id, name FROM users WHERE active = true;',
    'python3 -m venv .venv\nsource .venv/bin/activate\npip install -r requirements.txt',
    'sudo systemctl restart nginx\nsudo systemctl status nginx',
    'terraform init\nterraform plan\nterraform apply',
    'ls -la\ncd /var/log\ntail -f syslog',
    'chmod 755 deploy.sh\n./deploy.sh',
  ];
  for (const text of safe) {
    assert.deepEqual(ids(text), [], `false positive on: ${text}`);
  }
});

test('lang hi/gu localizes critical findings, falls back to English', () => {
  const hi = engine.scan('sudo rm -rf /', allRules, { lang: 'hi' });
  assert.match(hi[0].explain, /Undo nahi hai/);
  const gu = engine.scan('sudo rm -rf /', allRules, { lang: 'gu' });
  assert.match(gu[0].explain, /Undo nathi/);
  const en = engine.scan('sudo rm -rf /', allRules, { lang: 'fr' });
  assert.match(en[0].explain, /no undo/i);
});

test('every critical rule has hi and gu translations', () => {
  const { loadRuleFiles } = require('../scripts/build-rules.js');
  for (const { rules } of loadRuleFiles()) {
    for (const r of rules) {
      if (r.severity !== 'critical') continue;
      assert.ok(r.i18n && r.i18n.hi && r.i18n.hi.explain, r.id + ' missing hi');
      assert.ok(r.i18n && r.i18n.gu && r.i18n.gu.explain, r.id + ' missing gu');
    }
  }
});
