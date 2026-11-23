// Large immutable LFS objects stream at the edge rather than through a bounded
// function response. Only entries from the build-verified release manifests exist.
export function largeMapAssets(releases,limit=16*1024**2){
 const assets={};
 for(const release of releases)for(const [name,file]of Object.entries(release.manifest.files)){
  if(file.storage.bytes<=limit)continue;
  const value={url:'https://media.githubusercontent.com/media/hoebat/finfolk-next/'+release.commit+'/'+release.path.replace(/manifest\.json$/,'files/')+file.storage.path,
   bytes:file.storage.bytes,hash:file.hash,encoding:file.storage.encoding,type:name.endsWith('.tif')?'image/tiff; application=geotiff':name.endsWith('.png')?'image/png':name.endsWith('.gz')?'application/gzip':'application/json; charset=utf-8'};
  assets['/v1/map/releases/'+release.manifest.id+'/'+name]=value;
  if(release.manifest.coastalRelease&&name.startsWith('data/coastal/'+release.manifest.coastalRelease+'/')){
   const alias='/v1/coastal/'+name.slice('data/coastal/'.length);if(!assets[alias])assets[alias]=value;
  }
 }
 return assets;
}
export async function largeAssetResponse(request,assets,fetcher=fetch){
 const asset=assets[new URL(request.url).pathname];if(!asset)return;
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, HEAD, OPTIONS','Access-Control-Expose-Headers':'Content-Length, ETag','Content-Type':asset.type,'X-Content-Type-Options':'nosniff','X-FinFolk-Host':'netlify','ETag':'"'+asset.hash+'"','Cache-Control':'public, max-age=31536000, immutable'};
 const fail=()=>new Response(request.method==='HEAD'?null:JSON.stringify({error:'Dataset source temporarily unavailable'}),{status:502,headers:{...headers,'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers});
 if(request.headers.get('If-None-Match')===headers.ETag)return new Response(null,{status:304,headers});
 try{
  const response=await fetcher(asset.url,{method:request.method,headers:{'Accept-Encoding':'identity'},signal:request.signal,redirect:'follow'});
  if(!response.ok)return fail();
  const length=response.headers.get('Content-Length');if(length!==null&&Number(length)!==asset.bytes)return fail();
  headers['Content-Length']=String(asset.bytes);if(asset.encoding==='gzip')headers['Content-Encoding']='gzip';
  return new Response(request.method==='HEAD'?null:response.body,{headers});
 }catch{return fail();}
}
