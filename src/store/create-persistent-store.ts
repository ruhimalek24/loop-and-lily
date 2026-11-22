/**
 * A tiny generic store that keeps a value in memory and mirrors it to localStorage.
 *
 * Components read it with React's `useSyncExternalStore` (see the hooks below), which:
 *  - renders `serverSnapshot` on the server and during hydration (the server has no localStorage),
 *  - then switches to the saved browser value without a hydration mismatch,
 *  - re-renders every subscribed component when the value changes, even in another browser tab.
 */
import { useSyncExternalStore } from "react";

type Listener = () => void;
/** Either a new value or a function that computes it from the previous one (like React's setState). */
export type Updater<T> = T | ((previous: T) => T);

export interface PersistentStore<T> {
  getSnapshot: () => T;
  getServerSnapshot: () => T;
  subscribe: (listener: Listener) => () => void;
  setState: (updater: Updater<T>) => void;
}

export function createPersistentStore<T>(
  storageKey: string,
  initialValue: T,
  /** Validates data read from localStorage, which a user (or an old version of the app) could have changed. */
  isValid: (value: unknown) => value is T,
): PersistentStore<T> {
  let state: T | undefined; // `undefined` means "not read from localStorage yet"
  const listeners = new Set<Listener>();

  const readFromStorage = (): T => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw === null) return initialValue;
      const parsed: unknown = JSON.parse(raw);
      return isValid(parsed) ? parsed : initialValue;
    } catch {
      return initialValue; // blocked storage or invalid JSON
    }
  };

  const getSnapshot = (): T => {
    if (state === undefined) state = readFromStorage();
    return state;
  };

  const notify = () => listeners.forEach((listener) => listener());

  // Keep several open tabs in sync: the `storage` event fires in the *other* tabs.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey) return;
    state = undefined;
    notify();
  };

  return {
    getSnapshot,
    getServerSnapshot: () => initialValue,
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
    setState(updater) {
      const previous = getSnapshot();
      const next = typeof updater === "function" ? (updater as (previous: T) => T)(previous) : updater;
      if (Object.is(next, previous)) return;
      state = next;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* storage full or blocked: keep the in-memory value */
      }
      notify();
    },
  };
}

/** Generic hook: subscribe a component to any persistent store. */
export function useStore<T>(store: PersistentStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
}

const noopSubscribe = () => () => {};

/**
 * `false` on the server and during hydration, `true` once running in the browser.
 * Lets cart/wishlist pages show a skeleton instead of briefly claiming "your cart is empty".
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
