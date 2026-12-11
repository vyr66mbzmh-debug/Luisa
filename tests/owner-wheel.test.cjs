const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('offline wheel loads six classes once, remembers the selected class and completes each round', async () => {
  const data = Object.fromEntries(['A','B','C','D','E','F'].map(k => [k, ['Alex G','Alex K','Sam']]));
  const storage = new Map();
  let requests = 0;
  let now = 10000000;
  const sandbox = {window: {}, navigator: {}, Date:{now: () => now}, Math:{floor:Math.floor,random:() => 0},
    localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},
    fetch:async () => {requests++;return {ok:true,json:async()=>data};}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../scripts/owner-wheel.js'),'utf8'), sandbox);
  const api = sandbox.window.luisaOwnerWheel('/roster.json');
  assert.equal((await api.meta()).classes.length,6);
  assert.equal((await api.draw('B',false)).chosen.name,'Alex G');
  assert.equal((await api.draw('B',false)).chosen.name,'Alex K');
  assert.equal((await api.draw('B',true)).chosen.name,'Alex G');
  assert.equal((await api.draw('B',false)).chosen.name,'Sam');
  assert.equal((await api.draw('B',false)).chosen.name,'Alex G');
  assert.equal((await api.meta()).suggested,'B');
  now += 2400000;
  assert.equal((await api.draw('B',false)).chosen.name,'Alex G');
  assert.equal(requests,1);
  const next = sandbox.window.luisaOwnerWheel('/roster.json');
  assert.equal((await next.meta()).suggested,'B');
  assert.equal((await next.draw('B',false)).chosen.name,'Alex K');
  await assert.rejects(next.roster('missing'));
});
