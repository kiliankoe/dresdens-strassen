import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  getResolvedTheme,
  getThemePreference,
  initializeTheme,
  setThemePreference,
  subscribeToTheme,
} from "../src/lib/theme";

const STORAGE_KEY = "dresdens-strassen-theme";
const bootstrap = readFileSync(new URL("../index.html", import.meta.url), "utf8")
  .match(/<script>([\s\S]*?)<\/script>/)?.[1];

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
  vi.unstubAllGlobals();
});

function browser(saved: string | null = null, dark = false, blocked = false) {
  const values = new Map(saved === null ? [] : [[STORAGE_KEY, saved]]);
  const media = Object.assign(new EventTarget(), { matches: dark });
  const localStorage = {
    getItem: vi.fn((key: string) => {
      if (blocked) throw new Error("Storage blocked");
      return values.get(key) ?? null;
    }),
    setItem: vi.fn((key: string, value: string) => {
      if (blocked) throw new Error("Storage blocked");
      values.set(key, value);
    }),
  };
  const window = Object.assign(new EventTarget(), {
    localStorage,
    matchMedia: vi.fn(() => media),
  });
  const root = { dataset: {} as Record<string, string>, style: { colorScheme: "" } };
  const meta = {
    content: "",
    setAttribute(name: string, value: string) {
      if (name === "content") this.content = value;
    },
  };
  const document = { documentElement: root, querySelector: () => meta };
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", document);

  return {
    values, window, document, media, root, meta, localStorage,
    systemChange(next: boolean) {
      media.matches = next;
      media.dispatchEvent(new Event("change"));
    },
    storageChange(key: string | null = STORAGE_KEY) {
      window.dispatchEvent(Object.assign(new Event("storage"), { key }));
    },
  };
}

function start(saved: string | null = null, dark = false, blocked = false) {
  const env = browser(saved, dark, blocked);
  dispose = initializeTheme();
  return env;
}

describe("theme preference", () => {
  test.each([false, true])("defaults to the OS preference (dark: %s)", (dark) => {
    const { root, meta } = start(null, dark);
    expect(getThemePreference()).toBe("system");
    expect(getResolvedTheme()).toBe(dark ? "dark" : "light");
    expect(root.dataset.theme).toBe(getResolvedTheme());
    expect(root.style.colorScheme).toBe(getResolvedTheme());
    expect(meta.content).toBe(dark ? "#0c0c0c" : "#f2f3f0");
  });

  test.each(["light", "dark"] as const)("restores saved %s over the OS setting", (theme) => {
    start(theme, theme !== "dark");
    expect(getThemePreference()).toBe(theme);
    expect(getResolvedTheme()).toBe(theme);
  });

  test("ignores unknown stored values", () => {
    start("invalid", true);
    expect(getThemePreference()).toBe("system");
    expect(getResolvedTheme()).toBe("dark");
  });

  test("persists choices, updates the browser chrome, and notifies subscribers", () => {
    const { values, root, meta } = start();
    const listener = vi.fn();
    const unsubscribe = subscribeToTheme(listener);
    try {
      setThemePreference("dark");
      expect(values.get(STORAGE_KEY)).toBe("dark");
      expect(root.dataset.theme).toBe("dark");
      expect(meta.content).toBe("#0c0c0c");
      expect(listener).toHaveBeenCalledOnce();
      unsubscribe();
      setThemePreference("light");
      expect(root.dataset.theme).toBe("light");
      expect(listener).toHaveBeenCalledOnce();
    } finally {
      unsubscribe();
    }
  });

  test("tracks OS changes only in system mode and can return to it", () => {
    const { root, systemChange, values } = start();
    systemChange(true);
    expect(root.dataset.theme).toBe("dark");
    setThemePreference("light");
    systemChange(false);
    systemChange(true);
    expect(root.dataset.theme).toBe("light");
    setThemePreference("system");
    expect(values.get(STORAGE_KEY)).toBe("system");
    expect(root.dataset.theme).toBe("dark");
    systemChange(false);
    expect(root.dataset.theme).toBe("light");
  });

  test("works without readable or writable local storage", () => {
    const { root, systemChange } = start(null, true, true);
    expect(root.dataset.theme).toBe("dark");
    expect(() => setThemePreference("light")).not.toThrow();
    systemChange(false);
    systemChange(true);
    expect(getThemePreference()).toBe("light");
    expect(root.dataset.theme).toBe("light");
  });

  test("syncs changes and storage clearing from other tabs", () => {
    const { values, root, storageChange } = start();
    values.set(STORAGE_KEY, "dark");
    storageChange("unrelated");
    expect(root.dataset.theme).toBe("light");
    storageChange();
    expect(root.dataset.theme).toBe("dark");
    expect(getThemePreference()).toBe("dark");
    values.clear();
    storageChange(null);
    expect(getThemePreference()).toBe("system");
    expect(root.dataset.theme).toBe("light");
  });

  test("removes browser listeners on disposal", () => {
    const { root, values, storageChange, systemChange } = start();
    dispose?.();
    systemChange(true);
    expect(root.dataset.theme).toBe("light");
    values.set(STORAGE_KEY, "dark");
    storageChange();
    expect(getThemePreference()).toBe("system");
  });
});

describe("pre-render theme bootstrap", () => {
  test.each([
    [null, false, false, "light"],
    [null, true, false, "dark"],
    ["light", true, false, "light"],
    ["dark", false, false, "dark"],
    ["system", true, false, "dark"],
    ["invalid", true, false, "dark"],
    [null, true, true, "dark"],
  ] as const)("agrees with React for saved %s, OS dark %s, storage blocked %s", (saved, dark, blocked, expected) => {
    const env = browser(saved, dark, blocked);
    expect(bootstrap).toBeDefined();
    runInNewContext(bootstrap!, {
      document: env.document,
      localStorage: env.localStorage,
      matchMedia: env.window.matchMedia,
    });
    expect(env.root.dataset.theme).toBe(expected);
    expect(env.root.style.colorScheme).toBe(expected);
    expect(env.meta.content).toBe(expected === "dark" ? "#0c0c0c" : "#f2f3f0");
    dispose = initializeTheme();
    expect(getResolvedTheme()).toBe(expected);
  });
});
