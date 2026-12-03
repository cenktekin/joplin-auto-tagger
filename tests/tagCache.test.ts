import { describe, expect, it } from 'vitest';
import { TagCache, cacheKey } from '../src/tagCache';

describe('cacheKey', () => {
  it('is stable for the same content and tags', () => {
    expect(cacheKey('note', ['a', 'b'])).toBe(cacheKey('note', ['a', 'b']));
  });

  it('ignores tag order and case', () => {
    expect(cacheKey('note', ['B', 'a'])).toBe(cacheKey('note', ['a', 'b']));
  });

  it('changes when content changes', () => {
    expect(cacheKey('note one', ['a'])).not.toBe(cacheKey('note two', ['a']));
  });

  it('changes when the tag set changes', () => {
    expect(cacheKey('note', ['a'])).not.toBe(cacheKey('note', ['b']));
  });

  it('does not collide between content and tag boundaries', () => {
    expect(cacheKey('ab', [])).not.toBe(cacheKey('a', ['b']));
  });
});

describe('TagCache', () => {
  it('returns undefined for a miss', () => {
    expect(new TagCache().get('missing')).toBeUndefined();
  });

  it('stores and reads back tags', () => {
    const cache = new TagCache();
    cache.set('k', ['x']);
    expect(cache.get('k')).toEqual(['x']);
  });

  it('evicts the least recently used entry when over capacity', () => {
    const cache = new TagCache(2);
    cache.set('a', ['1']);
    cache.set('b', ['2']);
    cache.set('c', ['3']);
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toEqual(['2']);
    expect(cache.get('c')).toEqual(['3']);
  });

  it('keeps a recently read entry alive under eviction', () => {
    const cache = new TagCache(2);
    cache.set('a', ['1']);
    cache.set('b', ['2']);
    cache.get('a');
    cache.set('c', ['3']);
    expect(cache.get('a')).toEqual(['1']);
    expect(cache.get('b')).toBeUndefined();
  });

  it('reports its size and clears', () => {
    const cache = new TagCache();
    cache.set('a', ['1']);
    cache.set('b', ['2']);
    expect(cache.size).toBe(2);
    cache.clear();
    expect(cache.size).toBe(0);
  });
});
