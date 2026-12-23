/**
 * Django puts the API response of the opened page into index.html, which saves the first request.
 * The data describes only that page, so it can be taken once and only while its URL is open.
 */
let pageUrl = currentUrl();
let pageData = readPageData();

function currentUrl() {
  return window.location.pathname + window.location.search;
}

function readPageData(): unknown {
  const text = document.getElementById('initial-page-data')?.textContent;
  return text ? JSON.parse(text) : null;
}

export function takeInitialPageData<T>(): T | undefined {
  const data = pageUrl === currentUrl() ? pageData : null;
  pageData = null;
  pageUrl = '';
  return (data as T | null) ?? undefined;
}
