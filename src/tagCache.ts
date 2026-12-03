import { createHash } from 'crypto';

const DEFAULT_MAX_ENTRIES = 50;

export function cacheKey(content: string, tags: string[]): string {
  const normalizedTags = [...tags].map(t => t.trim().toLowerCase()).sort();
  return createHash('sha256').update(content).update('\u0000').update(normalizedTags.join('\u0001')).digest('hex');
}

export class TagCache {
  private readonly maxEntries: number;
  private readonly entries = new Map<string, string[]>();

  constructor(maxEntries: number = DEFAULT_MAX_ENTRIES) {
    this.maxEntries = maxEntries;
  }

  get(key: string): string[] | undefined {
    const hit = this.entries.get(key);
    if (!hit) return undefined;
    this.entries.delete(key);
    this.entries.set(key, hit);
    return hit;
  }

  set(key: string, tags: string[]): void {
    if (this.entries.has(key)) this.entries.delete(key);
    this.entries.set(key, tags);
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }

  get size(): number {
    return this.entries.size;
  }

  clear(): void {
    this.entries.clear();
  }
}

export const tagCache = new TagCache();
