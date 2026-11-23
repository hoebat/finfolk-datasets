import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';import {once} from 'node:events';import {gzipSync} from 'node:zlib';
import {createNetlifyFetcher} from '../src/netlify-fetch.mjs';
import {largeMapAssets,largeAssetResponse} from '../src/large-map-assets.mjs';
const id='a'.repeat(64),commit='b'.repeat(40),hash='c'.repeat(64),path='data/coastal/coastal-0123456789abcdef/coverage.geojson.gz';
const releases=[{commit,path:`datasets/runtime/releases/${id}/manifest.json`,manifest:{id,coastalRelease:'coastal-0123456789abcdef',files:{[path]:{hash,bytes:40*1024**2,storage:{path,bytes:40*1024**2,encoding:null}},'data/small.json':{hash,bytes:2,storage:{path:'data/small.json.gz',bytes:20,encoding:'gzip'}}}}}];
test('large-file routing is derived only from pinned manifests, retains coastal aliases and defers small requests',async()=>{
 const assets=largeMapAssets(releases),url=`https://datasets.finfolk.com.au/v1/map/releases/${id}/${path}`;
 assert.equal(Object.keys(assets).length,2);assert.ok(assets['/v1/coastal/coastal-0123456789abcdef/coverage.geojson.gz']);
 assert.equal(await largeAssetResponse(new Request('https://datasets.finfolk.com.au/v1/map/current'),assets),undefined);
 const response=await largeAssetResponse(new Request(url),assets,async(upstream,init)=>{assert.ok(upstream.startsWith('https://media.githubusercontent.com/media/hoebat/finfolk-next/'+commit+'/'));assert.equal(init.headers['Accept-Encoding'],'identity');return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Length':String(40*1024**2)}});});
 assert.equal(response.status,200);assert.equal(response.headers.get('Content-Length'),String(40*1024**2));assert.equal(response.headers.get('Content-Encoding'),null);assert.deepEqual(new Uint8Array(await response.arrayBuffer()),new Uint8Array([1,2,3]));
 const head=await largeAssetResponse(new Request(url,{method:'HEAD'}),assets,async()=>new Response(null,{headers:{'Content-Length':String(40*1024**2)}}));assert.equal(await head.text(),'');assert.equal(head.headers.get('Content-Length'),String(40*1024**2));
 const cached=await largeAssetResponse(new Request(url,{headers:{'If-None-Match':'"'+hash+'"'}}),assets,()=>assert.fail());assert.equal(cached.status,304);
 assert.equal((await largeAssetResponse(new Request(url,{method:'POST'}),assets)).status,405);
 const bad=await largeAssetResponse(new Request(url),assets,async()=>new Response('truncated',{headers:{'Content-Length':'9'}}));assert.equal(bad.status,502);assert.equal(bad.headers.get('Cache-Control'),'no-store');
});
test('Netlify upstream adapter removes decoded HTTP encoding but preserves raw LFS gzip bytes',async()=>{
 const raw=Buffer.from('exact provider bytes'),packed=gzipSync(raw);
 const server=http.createServer((req,res)=>{if(req.url==='/encoded')res.setHeader('Content-Encoding','gzip');res.setHeader('Content-Length',packed.length);res.end(packed);});server.listen(0,'127.0.0.1');await once(server,'listening');
 try{const fetcher=createNetlifyFetcher(),base='http://127.0.0.1:'+server.address().port;
  const decoded=await fetcher(base+'/encoded');assert.deepEqual(Buffer.from(await decoded.arrayBuffer()),raw);assert.equal(decoded.headers.get('Content-Encoding'),null);assert.equal(decoded.headers.get('Content-Length'),null);
  const stored=await fetcher(base+'/stored.gz');assert.deepEqual(Buffer.from(await stored.arrayBuffer()),packed);assert.equal(stored.headers.get('Content-Length'),String(packed.length));
 }finally{await new Promise(resolve=>server.close(resolve));}
});
