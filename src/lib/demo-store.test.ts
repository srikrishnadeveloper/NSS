import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDemoContinuity } from './demo-store';

class MemoryStorage {
  private rows = new Map<string, string>();

  get length() {
    return this.rows.size;
  }

  clear() {
    this.rows.clear();
  }

  getItem(key: string) {
    return this.rows.get(key) ?? null;
  }

  key(index: number) {
    return Array.from(this.rows.keys())[index] ?? null;
  }

  removeItem(key: string) {
    this.rows.delete(key);
  }

  setItem(key: string, value: string) {
    this.rows.set(key, String(value));
  }
}

describe('demo continuity erasure', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  it('removes only the six browser-demo continuity keys', () => {
    const demoKeys = [
      'nss-demo-students-v1',
      'nss-demo-payments-v1',
      'nss-demo-whatsapp-v1',
      'nss-demo-attendance-v1',
      'nss-demo-activities-v1',
      'nss-demo-active-parent-v1',
    ];
    demoKeys.forEach(key => localStorage.setItem(key, 'continuity'));
    localStorage.setItem('unrelated-review-preference', 'keep');

    clearDemoContinuity();

    demoKeys.forEach(key => expect(localStorage.getItem(key)).toBeNull());
    expect(localStorage.getItem('unrelated-review-preference')).toBe('keep');
  });
});
