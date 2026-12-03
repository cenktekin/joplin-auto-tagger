import { request as gaxiosRequest } from 'gaxios';

const GATEWAY_URL = 'http://127.0.0.1:7799';
const PROJECT = 'joplin-auto-tagger';

export interface LlmRequest {
  prompt: string;
  system?: string;
  temperature?: number;
  maxTokens?: number;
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
    return Array.isArray(parsed?.tags)
      ? parsed.tags.map((tag: unknown) => String(tag ?? '').trim()).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}
