import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

function createMemoryStorage() {
  let store = new Map();
  return {
    getItem(key) {
      return store.has(String(key)) ? store.get(String(key)) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    get length() {
      return store.size;
    },
  };
}

if (typeof window !== "undefined") {
  if (typeof globalThis.localStorage?.getItem !== "function") {
    const ls = createMemoryStorage();
    Object.defineProperty(globalThis, "localStorage", {
      value: ls,
      configurable: true,
    });
    Object.defineProperty(window, "localStorage", {
      value: ls,
      configurable: true,
    });
  }

  if (typeof globalThis.sessionStorage?.getItem !== "function") {
    const ss = createMemoryStorage();
    Object.defineProperty(globalThis, "sessionStorage", {
      value: ss,
      configurable: true,
    });
    Object.defineProperty(window, "sessionStorage", {
      value: ss,
      configurable: true,
    });
  }

  const originalMatchMedia = window.matchMedia?.bind(window);
  window.matchMedia = (query) => {
    if (query === "(prefers-reduced-motion: reduce)") {
      return {
        matches: true,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      };
    }
    return originalMatchMedia
      ? originalMatchMedia(query)
      : {
          matches: false,
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        };
  };

  if (!window.IntersectionObserver) {
    window.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  if (!window.ResizeObserver) {
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  if (!window.scrollTo) {
    window.scrollTo = () => {};
  }

  if (typeof HTMLMediaElement !== "undefined") {
    HTMLMediaElement.prototype.play = () => Promise.resolve();
    HTMLMediaElement.prototype.pause = () => {};
  }
}

afterEach(() => {
  vi.restoreAllMocks();
  if (typeof document !== "undefined") {
    cleanup();
    document.head
      .querySelectorAll('script[src*="vercel"], script[data-sdkn]')
      .forEach((s) => {
        s.remove();
      });
  }
  if (typeof window !== "undefined") {
    localStorage.clear();
    sessionStorage.clear();
    delete window.va;
    delete window.vaq;
    delete window.vam;
    delete window.si;
    delete window.siq;
  }
});
