import {assets} from '../../dist/netlify/large-assets.js';
import {largeAssetResponse} from '../../src/large-map-assets.mjs';
export default async request=>largeAssetResponse(request,assets);
export const config={path:['/v1/map/releases/*','/v1/coastal/*'],cache:'manual'};
