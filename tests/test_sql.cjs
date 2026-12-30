'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const initSqlJs = require('../vendor/sql-wasm.js');
const root = path.resolve(__dirname, '..');
const out = [];
// Use the same shipped worker and sample database as the browser.
const context = vm.createContext({
  initSqlJs: () => initSqlJs({locateFile: f => path.join(root, 'vendor', f)}),
  importScripts: (...files) => {
    for (const f of files) {
      if (f === 'data.js') vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), context);
    }
  },
  postMessage: data => out.push(data),
  performance,
  Uint8Array,
  console
});
vm.runInContext(fs.readFileSync(path.join(root, 'worker.js'), 'utf8'), context);
let id = 0;
async function send(kind, dataset, extra = {}) {
  await context.onmessage({data: {id: ++id, kind, dataset, ...extra}});
  const message = out.shift();
  assert.equal(message.id, id);
  return JSON.parse(JSON.stringify(message));
}
async function main() {
  let m = await send('reset', 'campus');
  assert.equal(m.schema.length, 3);
  m = await send('run', 'campus', {query: 'SELECT * FROM students;'});
  assert.equal(m.results[0].rows.length, 10);
  assert.equal(m.results[0].columns.length, 5);
  m = await send('run', 'campus', {query: 'SELECT name, marks FROM students WHERE marks >= 85 ORDER BY marks DESC;'});
  assert.equal(m.results[0].rows.length, 5);
  assert.equal(m.results[0].rows[0][1], 95);
  m = await send('run', 'campus', {query: 'SELECT department, COUNT(*) FROM students GROUP BY department;'});
  assert.equal(m.results[0].rows.length, 3);
  m = await send('run', 'campus', {query: 'SELECT s.name, c.course_name FROM enrollments e JOIN students s ON s.student_id=e.student_id JOIN courses c ON c.course_id=e.course_id;'});
  assert.equal(m.results[0].rows.length, 12);
  m = await send('run', 'campus', {query: 'CREATE TABLE demo(id INTEGER, name TEXT); INSERT INTO demo VALUES(1,\'Test\'); SELECT * FROM demo;'});
  assert.deepEqual(m.results[0].rows, [[1, 'Test']]);
  assert.ok(m.schema.some(t => t.name === 'demo'));
  m = await send('run', 'campus', {query: "UPDATE demo SET name='Updated' WHERE id=1; SELECT name FROM demo;"});
  assert.deepEqual(m.results[0].rows, [['Updated']]);
  m = await send('run', 'campus', {query: "DELETE FROM demo WHERE id=1; SELECT * FROM demo;"});
  assert.equal(m.results[0].rows.length, 0);
  m = await send('run', 'campus', {query: 'SELECT * FROM missing_table;'});
  assert.match(m.error, /no such table/i);
  m = await send('run', 'campus', {query: 'SELECT * FROM students;', challenge: 0});
  assert.equal(m.passed, true);
  m = await send('run', 'campus', {query: 'SELECT name FROM students;', challenge: 0});
  assert.equal(m.passed, false);
  m = await send('reset', 'retail');
  assert.equal(m.schema.length, 3);
  m = await send('run', 'retail', {query: 'SELECT SUM(o.quantity*p.price) FROM orders o JOIN products p ON o.product_id=p.product_id;', challenge: 2});
  assert.equal(m.passed, true);
  m = await send('reset', 'empty');
  assert.deepEqual(m.schema, []);
  m = await send('run', 'empty', {query:'WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n WHERE x<1100) SELECT x FROM n;'});
  assert.equal(m.results[0].rows.length, 1000);
  assert.equal(m.results[0].truncated, true);
  console.log('PASS: SQLite initialization, SELECT, WHERE, GROUP BY, JOIN, CREATE, INSERT, UPDATE, DELETE, errors, grading, dataset switching and result limiting.');
}
main().catch(err => { console.error(err); process.exitCode = 1; });
