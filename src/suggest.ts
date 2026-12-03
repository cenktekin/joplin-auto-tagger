import { buildPrompt, completeJson, parseTags } from './llmClient';
import { getOutputLanguage } from './settings';

export interface SuggestResult {
    tags?: string[];
    error?: string;
}

export async function suggestTagsForNote(noteContent: string, noteTags: unknown): Promise<SuggestResult> {
    const language = await getOutputLanguage();
    const existingTags: string[] = Array.isArray(noteTags) ? noteTags : [];

    const prompt = buildPrompt({ language, existingTags, content: noteContent });

    try {
        const content = await completeJson({
            prompt,
            system: 'You output JSON only.',
            temperature: 0.2,
            maxTokens: 400,
        });
        const tags = parseTags(content);
        if (tags.length > 0) return { tags };
        return { error: 'LLM yanıtından etiket çıkarılamadı. Not içeriğini değiştirip tekrar deneyin.' };
    } catch (err: any) {
        const msg = (err && (err.message || String(err))) || 'Unknown error';
        console.error('[AI Tag Suggester] LLM error:', msg);
        return { error: msg };
    }
}
