import { SiteConfig } from '../types';
import { SITE_ASSETS } from './siteAssetManifest';

// Resolve the published images to their bundled copies after a live config refresh.
export async function resolveSiteAssets(config: SiteConfig): Promise<SiteConfig> {
  const resolved = new Map<string, Promise<string>>();
  function resolve(source: string): Promise<string> {
    if (!source || SITE_ASSETS.some(asset => asset.path === source)) return Promise.resolve(source);
    if (!resolved.has(source)) {
      resolved.set(source, (async () => {
        if (!globalThis.crypto?.subtle) return source;
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
        const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
        return SITE_ASSETS.find(asset => asset.sourceHash === hash)?.path || source;
      })());
    }
    return resolved.get(source)!;
  }
  const [brandingIcon, favicon, heroImage] = await Promise.all([
    resolve(config.brandingIcon), resolve(config.favicon), resolve(config.heroImage)
  ]);
  return { ...config, brandingIcon, favicon, heroImage };
}
