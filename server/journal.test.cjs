'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function journal() {
  // Retarder l’écriture pour rendre le double clic reproductible sans temporisation.
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  const modal = { close() {} };
  const ctx = vm.createContext({ document: { querySelector: () => modal }, pending });
  const run = script => vm.runInContext(script, ctx);
  run('const vault={owner:true};');
  run(fs.readFileSync(path.join(__dirname, '../dist/app.js'), 'utf8').split('let ready=false;')[0]);
  run(`
    persist=()=>pending; render=()=>{}; notify=()=>{}; completeQuest=()=>null;
    state={days:{[day]:{targets:[],meals:[]}}};
    review={index:-1,type:1,items:[{id:'9104',g:100}]};
  `);
  return { run, finish };
}

test('deux validations rapprochées écrivent une seule entrée', async () => {
  const { run, finish } = journal();
  const saved = [run('saveMeal()'), run('saveMeal()')];
  finish();
  await Promise.all(saved);
  assert.equal(run('entries(day).length'), 1);
});

test('deux suppressions rapprochées conservent le repas suivant', async () => {
  const { run, finish } = journal();
  run("state.days[day].meals=[{type:1,items:[]},{type:2,items:[]}]; review.index=0");
  const saved = [run('saveMeal(true)'), run('saveMeal(true)')];
  finish();
  await Promise.all(saved);
  assert.equal(run('entries(day).length'), 1);
  assert.equal(run('entries(day)[0].type'), 2);
});
