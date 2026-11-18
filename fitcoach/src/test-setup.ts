import '@angular/compiler';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from '@angular/platform-browser/testing';
import { vi, expect } from 'vitest';

try {
  getTestBed().initTestEnvironment(
    BrowserTestingModule,
    platformBrowserTesting()
  );
} catch {
  // Already initialized
}

// In-memory Storage mock for sessionStorage / localStorage in test environments
class MockStorage implements Storage {
  private store: Record<string, string> = {};
  get length(): number {
    return Object.keys(this.store).length;
  }
  clear(): void {
    this.store = {};
  }
  getItem(key: string): string | null {
    return this.store[key] !== undefined ? this.store[key] : null;
  }
  key(index: number): string | null {
    return Object.keys(this.store)[index] || null;
  }
  removeItem(key: string): void {
    delete this.store[key];
  }
  setItem(key: string, value: string): void {
    this.store[key] = String(value);
  }
}

if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'sessionStorage', {
    value: new MockStorage(),
    writable: true,
  });
  Object.defineProperty(window, 'localStorage', {
    value: new MockStorage(),
    writable: true,
  });
}

// Jasmine compatibility shims
(globalThis as any).jasmine = {
  createSpy: (name?: string) => {
    const fn: any = vi.fn();
    fn.and = {
      callFake: (impl: any) => {
        fn.mockImplementation(impl);
        return fn;
      },
      returnValue: (val: any) => {
        fn.mockReturnValue(val);
        return fn;
      },
    };
    return fn;
  },
  objectContaining: (expected: any) => expect.objectContaining(expected),
  any: (type: any) => expect.any(type),
};

(globalThis as any).spyOn = (obj: any, method: string) => {
  const spy: any = vi.spyOn(obj, method);
  spy.and = {
    returnValue: (val: any) => {
      spy.mockReturnValue(val);
      return spy;
    },
    callFake: (impl: any) => {
      spy.mockImplementation(impl);
      return spy;
    },
  };
  return spy;
};
