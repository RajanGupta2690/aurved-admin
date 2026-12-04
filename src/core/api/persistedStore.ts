import { useSyncExternalStore } from 'react';
import { clearSampleDocuments } from './sampleDocuments';

/**
 * Demo storage. Every store keeps its value in memory and saves it to localStorage.
 * It stands in for an API. Change DEMO_DATA_VERSION whenever seed data changes shape,
 * so old saved data is not mixed with new seeds.
 */
export const DEMO_DATA_VERSION = 'v7';
const PREFIX = `aurved.demo.${DEMO_DATA_VERSION}.`;

export interface Store<T> {
  get: () => T;
  set: (next: T | ((previous: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
  /** Back to the seed. */
  reset: () => void;
}

const registry: Array<Store<unknown>> = [];

export function createStore<T>(name: string, seed: () => T, isValid?: (value: unknown) => value is T): Store<T> {
  const key = PREFIX + name;
  const listeners = new Set<() => void>();

  const load = (): T => {
    try {
      const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (!isValid || isValid(parsed)) return parsed as T;
      }
    } catch {
      // Unreadable data: use the seed.
    }
    return seed();
  };

  let current = load();
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(current));
    } catch {
      // Storage blocked or full. The demo keeps working in memory.
    }
    listeners.forEach((listener) => listener());
  };

  const store: Store<T> = {
    get: () => current,
    set: (next) => {
      const value = typeof next === 'function' ? (next as (previous: T) => T)(current) : next;
      if (value === current) return;
      current = value;
      save();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    reset: () => {
      current = seed();
      save();
    },
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      if (event.storageArea !== window.localStorage || (event.key !== key && event.key !== null)) return;
      current = load();
      listeners.forEach((listener) => listener());
    });
  }
  registry.push(store as Store<unknown>);
  return store;
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/** Keep the original sample school's saved data when a former single-school store becomes institution-scoped. */
export function createInstitutionStore<T>(name: string, sampleId: string, seed: () => T, empty: T, isValid: (value: unknown) => value is T) {
  type Scoped = { byInstitution: Record<string, T> };
  const isScoped = (value: unknown): value is Scoped => {
    if (!value || typeof value !== 'object' || !('byInstitution' in value)) return false;
    const entries = value.byInstitution;
    return !!entries && typeof entries === 'object' && !Array.isArray(entries) && Object.values(entries).every(isValid);
  };
  const store = createStore<T | Scoped>(name, () => ({ byInstitution: { [sampleId]: seed() } }), (value): value is T | Scoped => isScoped(value) || isValid(value));
  const scoped = (value: T | Scoped) => isScoped(value) ? value.byInstitution : { [sampleId]: value };
  const get = (id: string | undefined, value = store.get()) => id ? scoped(value)[id] ?? empty : empty;
  return {
    get,
    update: (id: string, change: (value: T) => T) => store.set((value) => ({ byInstitution: { ...scoped(value), [id]: change(get(id, value)) } })),
    useValue: (id?: string) => get(id, useStore(store)),
    useValues: () => scoped(useStore(store)),
  };
}

/** Puts every demo store back to its seed. */
export function resetAllDemoData() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith('aurved.demo.'))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // The in-memory stores still reset when browser storage is unavailable.
  }
  registry.forEach((store) => store.reset());
  clearSampleDocuments();
}
