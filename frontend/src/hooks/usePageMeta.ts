import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface PageMeta {
  title: string;
  description: string;
  /** The page should not appear in search engines. */
  noindex?: boolean;
}

const NOT_CANONICAL_PARAMS = ['page', 'ordering'];

function getCanonicalUrl(pathname: string, search: string) {
  const params = new URLSearchParams(search);
  NOT_CANONICAL_PARAMS.forEach(name => params.delete(name));
  const query = params.toString();
  return window.location.origin + pathname + (query && `?${query}`);
}

function setHeadTag(selector: string, tagName: 'meta' | 'link', attributes: Record<string, string>) {
  let tag = document.head.querySelector(selector);
  if (!tag) {
    tag = document.createElement(tagName);
    document.head.append(tag);
  }
  Object.entries(attributes).forEach(([name, value]) => tag.setAttribute(name, value));
}

const withoutTrailingSlash = (path: string) => path.replace(/\/+$/, '');

/** The HTML may have been cached for another page or have no tags at all, e.g. from the service worker. */
function hasServerRenderedTags() {
  const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) return false;
  const { pathname } = new URL(canonical.href);
  return withoutTrailingSlash(pathname) === withoutTrailingSlash(window.location.pathname);
}

/** The first page already has its tags, the server writes more detailed ones (see backend/seo). */
let serverRenderedUrl = hasServerRenderedTags() ? window.location.pathname + window.location.search : null;

/** Updates the meta tags on client-side navigation. */
export function usePageMeta({ title, description, noindex = false }: PageMeta) {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (pathname + search === serverRenderedUrl) return;
    serverRenderedUrl = null;

    document.title = title;
    setHeadTag('meta[name="description"]', 'meta', { name: 'description', content: description });
    setHeadTag('link[rel="canonical"]', 'link', {
      rel: 'canonical',
      href: getCanonicalUrl(pathname, search),
    });
    if (noindex) {
      setHeadTag('meta[name="robots"]', 'meta', { name: 'robots', content: 'noindex, follow' });
    } else {
      document.head.querySelector('meta[name="robots"]')?.remove();
    }
  }, [title, description, noindex, pathname, search]);
}
