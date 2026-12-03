declare const joplin: any;

interface Tag {
    id: string;
    title: string;
}

export async function pushThemeToPanel(panelId: string, setTheme: (theme: unknown) => void): Promise<void> {
    try {
        const theme = await joplin.settings.globalValue('theme');
        setTheme(theme);
        await joplin.views.panels.postMessage(panelId, { name: 'theme', value: theme });
        console.info('[AI Tag Suggester] Pushed theme to webview:', theme);
    } catch (error) {
        console.warn('[AI Tag Suggester] Unable to read/push theme, will rely on webview defaults:', error);
    }
}

export async function updatePanelWithCurrentNote(panelId: string): Promise<void> {
    const currentNote = await joplin.workspace.selectedNote();
    if (!currentNote) {
        console.info('[AI Tag Suggester] posting noteDataUpdate: null (no note selected)');
        joplin.views.panels.postMessage(panelId, { name: 'noteDataUpdate', note: null });
        return;
    }

    const noteTags = await joplin.data.get(['notes', currentNote.id, 'tags'], { fields: ['id', 'title'] });
    const tagTitles = noteTags.items.map((tag: Tag) => tag.title);

    const noteData = {
        id: currentNote.id,
        title: currentNote.title,
        content: currentNote.body,
        tags: tagTitles,
    };

    console.info('[AI Tag Suggester] posting noteDataUpdate:', {
        id: currentNote.id,
        title: currentNote.title,
        tags: tagTitles,
    });
    joplin.views.panels.postMessage(panelId, { name: 'noteDataUpdate', note: noteData });
}

export async function applyTagsToNote(noteId: string, tags: string[]): Promise<void> {
    if (!noteId || !tags) return;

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

    await Promise.all(tagIds.map(tagId => {
        console.info('[AI Tag Suggester] Linking tag to note:', { tagId, noteId });
        return joplin.data.post(['tags', tagId, 'notes'], null, { id: noteId });
    }));
}
