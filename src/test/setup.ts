import '@testing-library/jest-dom/vitest';

// jsdom does not implement scrolling.
window.scrollTo = () => {};

// jsdom has no layout: report the wide (desktop) layout unless a test sets `narrowViewport`.
declare global {
  // eslint-disable-next-line no-var
  var narrowViewport: boolean | undefined;
}
window.matchMedia = (query: string) =>
  ({
    media: query,
    get matches() {
      return !globalThis.narrowViewport;
    },
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
    onchange: null,
  }) as MediaQueryList;
afterEach(() => {
  globalThis.narrowViewport = undefined;
});
