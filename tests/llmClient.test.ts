import { describe, expect, it } from 'vitest';
import { buildPrompt, normalizeTags, parseTags } from '../src/llmClient';

describe('parseTags', () => {
  it('parses a plain JSON object', () => {
    expect(parseTags('{"tags":["alpha","beta"]}')).toEqual(['alpha', 'beta']);
  });

  it('parses JSON wrapped in a markdown fence with prose', () => {
    const content = 'Here you go:\n```json\n{"tags": ["rust", "wasm"]}\n```\nHope it helps.';
    expect(parseTags(content)).toEqual(['rust', 'wasm']);
  });

  it('parses JSON embedded between other braces-less text', () => {
    const content = '{"tags":["joplin-plugin"]} trailing text';
    expect(parseTags(content)).toEqual(['joplin-plugin']);
  });

  it('returns an empty array for malformed JSON', () => {
    expect(parseTags('{"tags":["broken",]}')).toEqual([]);
  });

  it('returns an empty array when the payload is not JSON at all', () => {
    expect(parseTags('no json here')).toEqual([]);
  });

  it('returns an empty array when tags is not an array', () => {
    expect(parseTags('{"tags":"single"}')).toEqual([]);
  });

  it('drops empty and whitespace-only entries and trims the rest', () => {
    expect(parseTags('{"tags":["  spaced  ","","   ",null]}')).toEqual(['spaced']);
  });

  it('normalizes casing, spaces and duplicates from the model output', () => {
    expect(parseTags('{"tags":["Machine Learning","machine-learning","  "] }')).toEqual([
      'machine-learning',
    ]);
  });
});

describe('normalizeTags', () => {
  it('lowercases and trims', () => {
    expect(normalizeTags(['  Rust Lang  '])).toEqual(['rust-lang']);
  });

  it('converts inner whitespace and underscores to single hyphens', () => {
    expect(normalizeTags(['deep_learning notes'])).toEqual(['deep-learning-notes']);
  });

  it('collapses repeated hyphens and strips edge hyphens', () => {
    expect(normalizeTags(['--a---b--'])).toEqual(['a-b']);
  });

  it('deduplicates after normalization, keeping first order', () => {
    expect(normalizeTags(['AI', 'ai', 'Ai'])).toEqual(['ai']);
  });

  it('filters out empty results', () => {
    expect(normalizeTags(['', '  ', '-', null, undefined, 42])).toEqual(['42']);
  });
});

describe('buildPrompt', () => {
  it('mentions the requested language', () => {
    expect(buildPrompt({ language: 'Turkish', content: 'not' })).toContain('in Turkish');
  });

  it('defaults the language to English', () => {
    expect(buildPrompt({ content: 'not' })).toContain('in English');
  });

  it('embeds the note content between the fences', () => {
    const prompt = buildPrompt({ content: 'merhaba dunya' });
    expect(prompt).toContain('---\nmerhaba dunya\n---');
  });

  it('includes existing tags as an exclusion instruction', () => {
    const prompt = buildPrompt({ content: 'not', existingTags: ['Alpha', 'beta'] });
    expect(prompt).toContain('The note already carries these tags: alpha, beta.');
    expect(prompt).toContain('Do not suggest them again');
  });

  it('omits the exclusion instruction when there are no existing tags', () => {
    expect(buildPrompt({ content: 'not', existingTags: [] })).not.toContain('Do not suggest them again');
  });

  it('caps existing tags at 30 entries', () => {
    const many = Array.from({ length: 40 }, (_, i) => `tag-${i}`);
    const prompt = buildPrompt({ content: 'not', existingTags: many });
    expect(prompt).toContain('tag-29');
    expect(prompt).not.toContain('tag-30');
  });

  it('always asks for exactly 5 tags and a JSON shape', () => {
    const prompt = buildPrompt({ content: 'not' });
    expect(prompt).toContain('exactly 5');
    expect(prompt).toContain('{ "tags": string[] }');
  });
});
