// No course, credentials or Cloudflare account are needed to run this test.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCipheriv, createHash, randomBytes, webcrypto} from 'node:crypto';
globalThis.crypto ??= webcrypto;
const source = await readFile(new URL('../scripts/release/finance-worker.js',import.meta.url));
const {default: worker} = await import('data:text/javascript;base64,' + source.toString('base64'));
const storageKey = randomBytes(32).toString('base64url');
const url = 'https://backup.example.test';
const path = '/example.pdf';
const sha = value => createHash('sha256').update(value).digest();
const iv = randomBytes(12);
const cipher = createCipheriv('aes-256-gcm',sha('pack:' + storageKey),iv);
cipher.setAAD(Buffer.from(path));
const data = Buffer.concat([iv,cipher.update('synthetic'),cipher.final(),cipher.getAuthTag()]);
let reads = 0;
const env = {FINANCE_SECRET:storageKey,ASSETS:{fetch(request){
  ++reads;
  assert.equal(new URL(request.url).pathname,'/sealed/'+sha(path).toString('hex')+'.bin');
  return new Response(data);
}}};
const run = (route,options={},config=env) => worker.fetch(new Request(url+route,options),config);
assert.equal((await run(path,{},{})).status,503);
const home = await run('/');
assert.equal(home.status,302);
assert.equal(home.headers.get('Location'),'/resources/teaching/v003/quant-finance/index.html');
assert.equal(home.headers.has('Set-Cookie'),false);
assert.equal((await run('/login',{method:'POST'})).status,405);
assert.equal((await run('/sealed/anything.bin')).status,404);
// The binding returns bytes even for stale names. It must never be queried
// for the old summaries, extracts or whole chapters, with or without a query.
const retiredBase = '/resources/teaching/v003/quant-finance/';
const retired = ['lesson-pdf/t00-l1-summary.pdf'];
for (let n=1;n<=20;n++) {
  const number = String(n).padStart(2,'0');
  retired.push('textbook/chapter-'+number+'.pdf');
  for (let l=1;l<=3;l++) {
    const id = 't'+number+'-l'+l;
    retired.push('lesson-pdf/'+id+'-summary.pdf');
    if (n!==20 || l===1) retired.push('teacher/'+id+'-chapter.pdf');
  }
}
assert.equal(retired.length,139);
for (const name of retired) {
  assert.equal((await run(retiredBase+name)).status,404);
  assert.equal((await run(retiredBase+name+'?old',{method:'HEAD'})).status,404);
}
assert.equal(reads,0);
const pdf = await run(path);
assert.equal(await pdf.text(),'synthetic');
assert.equal(pdf.headers.has('Set-Cookie'),false);
assert.match(pdf.headers.get('Cache-Control'),/no-store/);
assert.equal((await run(path,{headers:{cookie:'old=1'}})).status,200);
assert.equal((await run(path,{method:'HEAD'})).status,200);
data[12] ^= 1;
assert.equal((await run(path)).status,503);

// The Pages Function fetches only fixed course objects. Never forward user data.
const gateway = await readFile(new URL('../functions/resources/teaching/v003/quant-finance/[[path]].js',import.meta.url));
const {onRequest} = await import('data:text/javascript;base64,'+gateway.toString('base64'));
const route = (suffix,method='GET')=>onRequest({
  request:new Request(url+suffix,{method,headers:{cookie:'fixture=only',authorization:'fixture'}}),
  env:{ASSETS:{fetch:async()=>new Response('<header class="top library-header"><a href="./papers.html">Papers</a></header>')}}
});
const folder='/resources/teaching/v003/quant-finance/';
let count=0;
globalThis.fetch=async(address,options)=>{
  ++count;
  assert.equal(address,'https://luisa-finance-ec7431.pages.dev/'+folder.slice(1)+'index.html');
  assert.deepEqual(options,{method:'GET',redirect:'manual'});
  return new Response('<html><head></head><body><header class="extension-header">old</header><main>example</main></body></html>',
    {headers:{'content-type':'text/html','set-cookie':'fixture=1'}});
};
assert.equal((await route('/other/file.html')).status,404);
assert.equal((await route(folder+'index.html','POST')).status,405);
assert.equal((await route(folder+'x%2fy.pdf')).status,404);
assert.equal(count,0);
const proxy=await route(folder+'?example=1');
assert.equal(proxy.status,200);
assert.equal(proxy.headers.has('Set-Cookie'),false);
assert.match(proxy.headers.get('cache-control'),/no-store/);
const body=await proxy.text();
assert.match(body,/library-header/);
assert.match(body,/href="\/papers.html"/);
assert.doesNotMatch(body,/extension-header/);
assert.equal((await route(folder+'index.html','HEAD')).status,502);
globalThis.fetch=async()=>Response.redirect('https://example.test/');
assert.equal((await route(folder+'index.html')).status,502);
globalThis.fetch=async()=>new Response('<html>missing</html>',{headers:{'content-type':'text/html'}});
assert.equal((await route(folder+'lesson.pdf')).status,502);
