import zevoraLogo from '../assets/brands/logo1.png?inline';
import gemoraLogo from '../assets/brands/logo2.png?inline';
import avenorLogo from '../assets/logo.png?inline';

export { zevoraLogo, gemoraLogo, avenorLogo };
export const mashaLogo = gemoraLogo;

export interface BrandLogoEntry {
  match: string;
  logo: string;
}

/** Fixed two-brand logo marks matched against brand name or code returned by the API. */
export const brandLogos: BrandLogoEntry[] = [
  { match: 'zevora', logo: zevoraLogo },
  { match: 'zvr', logo: zevoraLogo },
  { match: 'gemora', logo: gemoraLogo },
  { match: 'gmr', logo: gemoraLogo },
  { match: 'avenor', logo: avenorLogo }
];

export function resolveBrandLogo(name?: string | null, code?: string | null, apiLogo?: string | null): string | undefined {
  const query = `${name ?? ''} ${code ?? ''}`.toLowerCase();
  const matched = brandLogos.find((b) => query.includes(b.match))?.logo;
  if (matched) return matched;

  if (apiLogo) {
    const clean = apiLogo.trim();
    if (clean === '/logo1.png' || clean === 'logo1.png' || clean === './logo1.png') return zevoraLogo;
    if (clean === '/logo2.png' || clean === 'logo2.png' || clean === './logo2.png') return gemoraLogo;
    if (clean === '/logo.png' || clean === 'logo.png' || clean === './logo.png') return avenorLogo;
    return clean;
  }

  return undefined;
}

/**
 * Resolves sub-brand identity for the two fixed brands (Zevora Custom or Gemora).
 */
export function resolveSubBrand(name?: string | null, code?: string | null): { name: string; logo: string } {
  const query = `${name ?? ''} ${code ?? ''}`.toLowerCase();
  if (query.includes('gemora') || query.includes('gmr')) {
    return { name: 'Gemora', logo: gemoraLogo };
  }
  if (query.includes('zevora') || query.includes('zvr')) {
    return { name: 'Zevora Custom', logo: zevoraLogo };
  }
  if (name && !query.includes('avenor')) {
    const customLogo = resolveBrandLogo(name, code);
    return { name, logo: customLogo || zevoraLogo };
  }
  return { name: 'Zevora Custom', logo: zevoraLogo };
}
