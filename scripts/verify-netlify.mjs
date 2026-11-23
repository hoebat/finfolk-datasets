import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const base=new URL(process.argv[2]||'https://finfolk-datasets.netlify.app');
if(base.protocol!=='https:'&&base.hostname!=='127.0.0.1')throw Error('Expected HTTPS or a local test URL');
const get=(path,method='GET',headers={})=>fetch(new URL(path,base),{method,headers,redirect:'error',signal:AbortSignal.timeout(40000)});
const root=await get('/');assert.equal(root.status,200);const html=await root.text();assert.match(html,/Dataset navigation/);
for(const file of ['app.js','styles.css','appearance.js','finfolk-icon.svg'])assert.equal((await get('/'+file)).status,200,file);
const catalogue=await(await get('/v1/catalogue')).json();assert.equal(catalogue.datasets.length,139);assert.ok(catalogue.datasets.every(r=>r.publication==='published'));
assert.equal((await get('/admin')).status,404);assert.equal((await get('/v1/catalogue','POST')).status,405);assert.equal((await get('/v1/catalogue','OPTIONS')).status,204);assert.equal(await(await get('/v1/catalogue','HEAD')).text(),'');
const health=await get('/health');assert.equal(health.status,200);assert.equal(health.headers.get('X-FinFolk-Host'),'netlify');
const current=await(await get('/v1/map/current')).json(),manifest=await(await get(new URL('manifest.json',current.base))).json();assert.equal(current.id,manifest.id);assert.equal(manifest.rasterCount,1);
assert.equal(new URL(current.base).origin,base.origin);
for(const file of ['data/catalog.json','data/downloads.json','data/explore-contours/manifest.json']){
 const r=await get(new URL(file,current.base));assert.equal(r.status,200,file);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'*');
 const bytes=Buffer.from(await r.arrayBuffer()),meta=manifest.files[file];assert.equal(bytes.length,meta.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),meta.hash,file);
}
const style=await(await get('/v1/map/providers/openfreemap/styles/liberty')).json();assert.ok(style.glyphs.startsWith(base.origin+'/v1/map/providers/'));assert.ok(style.sources.openmaptiles.url.startsWith(base.origin+'/v1/map/providers/'));
const terrain=await get('/v1/map/providers/terrain/0/0/0.png');assert.equal(terrain.status,200);assert.deepEqual([...new Uint8Array(await terrain.arrayBuffer()).slice(0,8)],[137,80,78,71,13,10,26,10]);
const large=JSON.parse((await readFile('dist/netlify/large-assets.js','utf8')).slice('export const assets='.length).trim().replace(/;$/,''));
for(const [path,meta]of Object.entries(large)){
 const r=await get(path,'HEAD');assert.equal(r.status,200,path);assert.equal(Number(r.headers.get('Content-Length')),meta.bytes,path);assert.equal(r.headers.get('X-FinFolk-Host'),'netlify');assert.equal(r.headers.get('ETag'),'"'+meta.hash+'"');
}
console.log(JSON.stringify({verified:base.origin,publishedDatasets:catalogue.datasets.length,mapRelease:current.id,largeFileRoutes:Object.keys(large).length,host:'netlify'}));
