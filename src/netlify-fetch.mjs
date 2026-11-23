// Node fetch decodes HTTP content encodings automatically. Never forward the
// encoded length/encoding for a decoded body. Stored LFS gzip files have no HTTP
// content encoding and keep their original compressed-byte contract.
export function createNetlifyFetcher(fetcher=fetch){
 return async(url,options={})=>{
  const {cf,...init}=options,headers=new Headers(init.headers);
  headers.set('Accept-Encoding','identity');
  const response=await fetcher(url,{...init,headers});
  if(!/^(gzip|deflate|br)$/i.test(response.headers.get('Content-Encoding')||''))return response;
  const normalized=new Headers(response.headers);normalized.delete('Content-Encoding');normalized.delete('Content-Length');
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers:normalized});
 };
}
