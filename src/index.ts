import { SettingItemType } from 'api/types';
import { completeJson, parseTags } from './llmClient';

// The Joplin API object is provided as a global, so we declare it here
// to make TypeScript aware of it.
declare const joplin: any;

interface Tag {
    id: string;
    title: string;
}

async function pushThemeToPanel() {
    try {
        // Joplin stores theme as a numeric id or string depending on version
        const theme = await joplin.settings.globalValue('theme');
        currentTheme = theme;
        await joplin.views.panels.postMessage(panel, { name: 'theme', value: theme });
        console.info('[AI Tag Suggester] Pushed theme to webview:', theme);
    } catch (error) {
        console.warn('[AI Tag Suggester] Unable to read/push theme, will rely on webview defaults:', error);
    }
}

let panel: string;
let panelReady = false;
let currentTheme: any = null;

// Fetches the full data for the currently selected note and sends it to the panel
async function updatePanelWithCurrentNote() {
    const currentNote = await joplin.workspace.selectedNote();
    if (!currentNote) {
        // Do NOT overwrite the webview HTML; inform the webview instead
        console.info('[AI Tag Suggester] posting noteDataUpdate: null (no note selected)');
        joplin.views.panels.postMessage(panel, {
            name: 'noteDataUpdate',
            note: null,
        });

        return;
    }

    // Fetch note tags
    const noteTags = await joplin.data.get(['notes', currentNote.id, 'tags'], { fields: ['id', 'title'] });
    const tagTitles = noteTags.items.map((tag: Tag) => tag.title);

    const noteData = {
        id: currentNote.id,
        title: currentNote.title,
        content: currentNote.body,
        tags: tagTitles,
    };
    
    // Post the note data to the webview
    console.info('[AI Tag Suggester] posting noteDataUpdate:', {
        id: currentNote.id,
        title: currentNote.title,
        tags: tagTitles,
    });
    joplin.views.panels.postMessage(panel, {
        name: 'noteDataUpdate',
        note: noteData
    });
}

// Applies an array of tag titles to a specific note
async function applyTagsToNote(noteId: string, tags: string[]) {
    if (!noteId || !tags) return;
    // Normalize input tags
    const normalized = Array.from(new Set(
        tags
            .map(t => (t ?? '').toString().trim().toLowerCase())
            .filter(t => t.length > 0)
    ));
    console.info('[AI Tag Suggester] applyTagsToNote(normalized):', normalized);
    if (normalized.length === 0) {
        console.warn('[AI Tag Suggester] No valid tags to apply. Aborting.');
        return;
    }

    // Find existing tags by exact title (case-insensitive), otherwise create
    const tagIds = await Promise.all(normalized.map(async (tagTitle) => {
        const search = await joplin.data.get(['tags'], { query: tagTitle, fields: ['id', 'title'] });
        const exact = (search.items || []).find((it: Tag) => (it.title || '').toLowerCase() === tagTitle);
        if (exact) {
            console.info('[AI Tag Suggester] Found existing tag id for', tagTitle, '->', exact.id);
            return exact.id;
        }
        const created = await joplin.data.post(['tags'], null, { title: tagTitle });
        console.info('[AI Tag Suggester] Created tag', tagTitle, '->', created.id);
        return created.id;
    }));

    // Associate each tag with the note
    await Promise.all(tagIds.map(tagId => {
        console.info('[AI Tag Suggester] Linking tag to note:', { tagId, noteId });
        return joplin.data.post(['tags', tagId, 'notes'], null, { id: noteId });
    }));

    // Refresh the panel with updated tags
    await updatePanelWithCurrentNote();
}

joplin.plugins.register({
    onStart: async function() {
        console.info('AI Tag Suggester plugin initializing...');

        try {
            await joplin.settings.registerSection('aiTagSuggesterSection', {
                label: 'AI Tag Suggester',
                iconName: 'fas fa-tags',
            });
            console.info('[AI Tag Suggester] Settings section registered');
        } catch (error) {
            console.error('[AI Tag Suggester] Failed to register settings section:', error);
        }

        await joplin.settings.registerSettings({
            outputLanguage: {
                value: 'English',
                type: SettingItemType.String,
                section: 'aiTagSuggesterSection',
                public: true,
                label: 'Output Language',
                description: 'Language for generated tags (e.g., English, Traditional Chinese, Turkish).',
            },
        });
        console.info('[AI Tag Suggester] Settings registered successfully');

        panel = await joplin.views.panels.create('ai_tag_suggester_panel');
        console.info('[AI Tag Suggester] Panel created:', panel);

        // Register message handler BEFORE loading the webview so early messages are received
        joplin.views.panels.onMessage(panel, async (message: any) => {
            console.info('[AI Tag Suggester] onMessage received:', message?.name);
            if (message.name === 'webviewReady') {
                panelReady = true;
                console.info('[AI Tag Suggester] webviewReady received; updating panel with current note');
                await updatePanelWithCurrentNote();
                await pushThemeToPanel();
                return;
            }
            if (message.name === 'applyTags') {
                console.info('[AI Tag Suggester] applyTags for note', message?.noteId, message?.tags);
                await applyTagsToNote(message.noteId, message.tags);
                return;
            }
            if (message.name === 'requestCurrentNote') {
                console.info('[AI Tag Suggester] requestCurrentNote received');
                await updatePanelWithCurrentNote();
                return;
            }
            if (message.name === 'ping') {
                console.info('[AI Tag Suggester] ping received -> responding pong');
                return { name: 'pong' };
            }
            if (message.name === 'suggestTags') {
                console.info('[AI Tag Suggester] suggestTags invoked');
                const outputLanguage = (await joplin.settings.value('outputLanguage')) || 'English';

                const existingTags: string[] = Array.isArray(message.noteTags)
                    ? message.noteTags.map((t: unknown) => String(t ?? '').trim()).filter((t: string) => t.length > 0).slice(0, 30)
                    : [];
                const existingTagsInstruction = existingTags.length > 0
                    ? ' The note already carries these tags: ' + existingTags.join(', ') + '. Do not suggest them again; propose complementary tags only.'
                    : '';

                const prompt = `You are an expert at analyzing text and extracting key topics to be used as tags.\nAnalyze the following note content. Based on your analysis, generate exactly 5 relevant and concise tags in ${outputLanguage}.\nEach tag should be 1-3 words long and use lowercase letters, with hyphens instead of spaces (e.g., 'project-management').${existingTagsInstruction}\nReturn your response as a JSON object with the shape { \"tags\": string[] } and nothing else.\n\nNote Content:\n---\n${message.noteContent}\n---`;

                // Sağlayıcı/model merkezi yapılandırmadan gelir (Karargah / shared/llm gateway).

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
        });

        // Set a minimal HTML shell and inject the compiled script via addScript
        const shellHtml = `<!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <style>
                    /* Minimal reset to avoid Joplin styles leaking */
                    html, body { margin: 0 !important; padding: 0 !important; background: transparent !important; }
                    #root { isolation: isolate; background: transparent !important; }
                    .js-warning { font-family: sans-serif; color: #999; font-size: 12px; }
                </style>
            </head>
            <body style="background: transparent !important; margin: 0 !important; padding: 0 !important;">
                <div id="root" style="background: transparent !important; margin: 0 !important; padding: 0 !important;">
                    <span class="js-warning">If you see this, webview.js did not run yet…</span>
                </div>
            </body>
            </html>`;
        await joplin.views.panels.setHtml(panel, shellHtml);
        console.info('[AI Tag Suggester] Minimal HTML shell set');
        await joplin.views.panels.addScript(panel, 'webview.js');
        console.info('[AI Tag Suggester] webview.js injected via addScript');

        // Watch for theme changes and forward to webview
        try {
            joplin.settings.onChange(async (_event: any) => {
                await pushThemeToPanel();
            });
        } catch (error) {
            console.warn('[AI Tag Suggester] settings.onChange could not be registered; theme will not follow host changes:', error);
        }

        await joplin.commands.register({
            name: 'toggleTagSuggesterPanel',
            label: 'Toggle AI Tag Suggester',
            iconName: 'fas fa-tags',
            execute: async () => {
                const isVisible = await joplin.views.panels.visible(panel);
                await joplin.views.panels.show(panel, !isVisible);
            },
        });

        await joplin.views.menuItems.create('toggleTagSuggesterMenuItem', 'toggleTagSuggesterPanel', 'tools');

        // Listen for note selection changes and update the panel
        joplin.workspace.onNoteSelectionChange(async () => {
            if (!panelReady) return;
            await updatePanelWithCurrentNote();
        });

        // Also update when the plugin starts
        if (panelReady) {
            await updatePanelWithCurrentNote();
        }
    },
});