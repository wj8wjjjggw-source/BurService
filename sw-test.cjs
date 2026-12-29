const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const scope='https://example.test/BurService/',store=new Map(),events={};let stale=false,offline=false;
const cache={put:async(k,v)=>store.set(String(k),v),match:async(k)=>store.get(k.url||String(k))};
const context={URL,Request,Response,caches:{open:async()=>cache,keys:async()=>['mudlab-8','mudlab-9'],delete:async()=>true},self:{registration:{scope},oninstall:null,onactivate:null,onfetch:null,skipWaiting:async()=>{},clients:{claim:async()=>{}}},fetch:async r=>{
if(offline)throw Error('offline');let p=new URL(r.url||r).pathname;
if(p.endsWith('index.html')||p===new URL(scope).pathname)return new Response(stale?'old':fs.readFileSync('index.html'));
if(p.endsWith('app.js'))return new Response(stale?'old':fs.readFileSync('app.js'));return new Response('asset');
}};
vm.runInNewContext(fs.readFileSync('sw.js','utf8'),context);
function install(){let promise;context.self.oninstall({waitUntil:p=>promise=p});return promise}
(async()=>{stale=true;await assert.rejects(install());assert.equal(store.size,0);stale=false;await install();assert.equal(store.size,5);offline=true;
let result;context.self.onfetch({request:{method:'GET',url:scope,mode:'navigate'},respondWith:p=>result=p});assert.match(await (await result).text(),/mudlab-version/);
let asset;context.self.onfetch({request:{method:'GET',url:scope+'app.js?v=10',mode:'script'},respondWith:p=>asset=p});assert.match(await (await asset).text(),/stuckScores/);
console.log('SW PASS: stale deployment rejected; offline HTML and script available');})().catch(e=>{console.error(e);process.exit(1)});
