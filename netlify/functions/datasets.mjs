import worker from '../../dist/server/index.js';
import {createNetlifyFetcher} from '../../src/netlify-fetch.mjs';
const fetcher=createNetlifyFetcher();
export default async request=>{
 const response=await worker.fetch(request,{fetcher});
 const headers=new Headers(response.headers);headers.set('X-FinFolk-Host','netlify');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
};
export const config={path:'/*',preferStatic:true};
