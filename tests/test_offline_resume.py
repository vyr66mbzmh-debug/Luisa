"""Synthetic worker storage proves private resume integrity and quota accounting."""
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class OfflineResumeIntegrity(unittest.TestCase):
    def test_private_staged_corruption_and_retained_storage(self):
        probe = r"""
const vm=require('vm'),fs=require('fs'),assert=require('assert/strict'),{webcrypto}=require('crypto');
class Cache {
 constructor(){this.data=new Map()}
 async put(key,response){this.data.set(String(key.url||key),response.clone())}
 async match(key){return this.data.get(String(key.url||key))?.clone()}
 async keys(){return [...this.data.keys()].map(url=>({url}))}
 async delete(key){return this.data.delete(String(key.url||key))}
}
async function run(kind){
 const stores=new Map(),requests=[],messages=[];
 const caches={open:async k=>{if(!stores.has(k))stores.set(k,new Cache());return stores.get(k)},keys:async()=>[...stores.keys()],delete:async k=>stores.delete(k)};
 caches.match=async (key,{cacheName})=>stores.get(cacheName)?.match(key);
 const bodies=kind==='quota'?{'saved.js':'x'.repeat(400),'missing.js':'y'.repeat(200)}:{'bundle.js':'valid'};
 const files={};for(const [path,body]of Object.entries(bodies))files[path]={bytes:Buffer.byteLength(body),sha256:Buffer.from(await webcrypto.subtle.digest('SHA-256',Buffer.from(body))).toString('hex')};
 const pack={device:'teacher-AL',revision:'one',htmlTransform:'a'.repeat(64),files};
 const context={URL,Response,Request,Headers,crypto:webcrypto,caches,navigator:{storage:{estimate:async()=>({quota:kind==='quota'?401:1e9,usage:kind==='quota'?400:0})}},
 self:{registration:{scope:'https://test/'},location:{href:'https://test/room-sw.js?mode=teacher',origin:'https://test'},clients:{matchAll:async()=>[{id:'c',postMessage:x=>messages.push(x)}]},addEventListener:()=>{}},
 fetch:async u=>{const url=String(u);requests.push(url);return url.endsWith('teacher-pack')?Response.json(pack):new Response(bodies[new URL(url).pathname.slice(1)])}};
 vm.createContext(context);vm.runInContext(fs.readFileSync('student_server/room-sw.js','utf8'),context);
 const name='luisa-teacher-teacher-AL-one-aaaaaaaaaaaa-/',stage=await caches.open(name);
 await stage.put('https://test/'+(kind==='quota'?'saved.js':'bundle.js'),new Response(kind==='quota'?bodies['saved.js']:'CORRUPT'));
 if(kind==='active')await(await caches.open('luisa-teacher-metadata-v1-/')).put('https://test/room-cache-state',Response.json({name,revision:pack.revision,files,htmlTransform:pack.htmlTransform}));
 await vm.runInContext('update()',context);
 const marker=await(await caches.open('luisa-teacher-metadata-v1-/')).match('https://test/room-cache-state');assert(marker,'resume must commit a complete pack');
 assert.equal((await marker.json()).name,name);
 for(const [path,body]of Object.entries(bodies))assert.equal(await(await stage.match('https://test/'+path)).text(),body);
 assert.deepEqual(requests,['https://test/teacher-pack','https://test/'+(kind==='quota'?'missing.js':'bundle.js')]);
 assert(messages.some(x=>x.text.includes('latest version downloaded')));
 // Model a delayed callback issuing reads and a pin after sign-out.
 context.oldGeneration={name,files};
 await vm.runInContext('clear()',context);
 await vm.runInContext(`(async()=>{
   await state();await savedProgress();await readPin('c');
   await saved(oldGeneration,new URL('https://test/bundle.js'));
   await pin('c',oldGeneration.name);
 })()`,context);
 assert.deepEqual(await caches.keys(),[],'late callbacks must not recreate a signed-out cache');
 // A stale tab can wake a fresh worker after sign-out. Neither a denied
 // request nor an offline retry may allocate a progress cache.
 for(const denied of [true,false]){
   const handlers={};
   const fresh={...context,self:{...context.self,addEventListener:(key,fn)=>handlers[key]=fn},
     fetch:async()=>{if(denied)return new Response(null,{status:401});throw Error('offline')}};
   vm.createContext(fresh);
   vm.runInContext(fs.readFileSync('student_server/room-sw.js','utf8'),fresh);
   let task;
   handlers.message({data:{type:'room-update',automatic:true},source:{id:'c'},waitUntil:p=>task=p});
   await task;
   assert.match(messages.at(-1).text,denied?/Sign in/:/reconnect/);
   assert.deepEqual(await caches.keys(),[],'no persistent status until admitted');
 }
}
(async()=>{await run('staged');await run('active');await run('quota')})().catch(e=>{console.error(e);process.exit(1)});
"""
        subprocess.run(['node', '-e', probe], cwd=ROOT, check=True, capture_output=True, text=True)
