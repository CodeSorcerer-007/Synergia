import { useEffect } from 'react';

export const DEFAULT_TITLE = 'SYNERGIA: Real-World Challenges to Verified Solutions';
export const DEFAULT_DESCRIPTION =
  'SYNERGIA connects organizations facing real engineering, civic, climate, healthcare, and education challenges with multidisciplinary teams who collaborate in structured workspaces and publish verified outcomes.';
const SITE_ORIGIN = 'https://synergia-zeta.vercel.app';

function upsertMeta(selector, createAttr, createKey, content) {
  if (typeof document === 'undefined' || !content) return;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(createAttr, createKey);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  if (typeof document === 'undefined' || !href) return;
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Keep document title, meta description, OpenGraph/Twitter tags, and canonical URL aligned with the active route.
 * @param {{ title?: string, description?: string, path?: string }} options
 */
export function usePageMeta({ title, description, path } = {}) {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const fullTitle = title ? `${title} — SYNERGIA` : DEFAULT_TITLE;
    const finalDescription = description || DEFAULT_DESCRIPTION;
    const pathname = path ?? (typeof window !== 'undefined' ? window.location.pathname : '/');
    const canonicalUrl = `${SITE_ORIGIN}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;

    document.title = fullTitle;
    upsertMeta('meta[name="description"]', 'name', 'description', finalDescription);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', finalDescription);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', finalDescription);
    upsertCanonical(canonicalUrl);
  }, [title, description, path]);
}
