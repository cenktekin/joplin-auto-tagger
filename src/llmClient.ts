import { request as gaxiosRequest } from 'gaxios';

const GATEWAY_URL = 'http://127.0.0.1:7799';
const PROJECT = 'joplin-auto-tagger';

export interface LlmRequest {
  prompt: string;
  system?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface PromptOptions {
  language?: string;
  existingTags?: string[];
  content: string;
}

export async function completeJson(options: LlmRequest): Promise<string> {
  const messages = [
    ...(options.system ? [{ role: 'system', content: options.system }] : []),
    { role: 'user', content: options.prompt },
  ];

  let response: any;
  try {
    response = await gaxiosRequest<any>({
      url: `${GATEWAY_URL}/v1/chat/completions?project=${PROJECT}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: {
        messages,
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 400,
        response_format: { type: 'json_object' },
      },
      responseType: 'json',
      timeout: 90000,
      validateStatus: () => true,
    });
  } catch (error: any) {
    const reason = error?.message || String(error);
    throw new Error(
      `LLM gateway'e ulaşılamadı (${GATEWAY_URL}). Karargah → LLM panelinden gateway'i başlatın (shared/llm serve). (${reason})`,
    );
  }

  const payload = response.data;
  if (response.status >= 400) {
    const message =
      payload?.error?.message ?? payload?.message ?? `LLM hatası (${response.status})`;
    throw new Error(message);
  }

  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('LLM boş yanıt döndürdü — token bütçesi yetersiz olabilir');
  }
  return content;
}

export function parseTags(content: string): string[] {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  const raw = start >= 0 && end > start ? content.slice(start, end + 1) : content;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.tags)) return [];
    return normalizeTags(parsed.tags);
  } catch {
    return [];
  }
}

export function normalizeTags(raw: unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const value = String(item ?? '')
      .trim()
      .toLowerCase()
      .replace(/[_\s]+/g, '-')
      .replace(/-{2,}/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!value || seen.has(value)) continue;
    seen.add(value);
    out.push(value);
  }
  return out;
}

export function buildPrompt({ language = 'English', existingTags = [], content }: PromptOptions): string {
  const tags = normalizeTags(existingTags).slice(0, 30);
  const existingTagsInstruction = tags.length > 0
    ? ' The note already carries these tags: ' + tags.join(', ') + '. Do not suggest them again; propose complementary tags only.'
    : '';

  return `You are an expert at analyzing text and extracting key topics to be used as tags.\nAnalyze the following note content. Based on your analysis, generate exactly 5 relevant and concise tags in ${language}.\nEach tag should be 1-3 words long and use lowercase letters, with hyphens instead of spaces (e.g., 'project-management').${existingTagsInstruction}\nReturn your response as a JSON object with the shape { "tags": string[] } and nothing else.\n\nNote Content:\n---\n${content}\n---`;
}
