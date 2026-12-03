import { applyTagsToNote, pushThemeToPanel, updatePanelWithCurrentNote } from './notePanel';
import { panelState } from './panelState';
import { suggestTagsForNote } from './suggest';

declare const joplin: any;

export async function handlePanelMessage(message: any): Promise<any> {
    console.info('[AI Tag Suggester] onMessage received:', message?.name);

    if (message.name === 'webviewReady') {
        panelState.ready = true;
        console.info('[AI Tag Suggester] webviewReady received; updating panel with current note');
        await updatePanelWithCurrentNote(panelState.id);
        await pushThemeToPanel(panelState.id, theme => { panelState.theme = theme; });
        return undefined;
    }

    if (message.name === 'applyTags') {
        console.info('[AI Tag Suggester] applyTags for note', message?.noteId, message?.tags);
        await applyTagsToNote(message.noteId, message.tags);
        await updatePanelWithCurrentNote(panelState.id);
        return undefined;
    }

    if (message.name === 'requestCurrentNote') {
        console.info('[AI Tag Suggester] requestCurrentNote received');
        await updatePanelWithCurrentNote(panelState.id);
        return undefined;
    }

    if (message.name === 'ping') {
        console.info('[AI Tag Suggester] ping received -> responding pong');
        return { name: 'pong' };
    }

    if (message.name === 'suggestTags') {
        console.info('[AI Tag Suggester] suggestTags invoked');
        return suggestTagsForNote(message.noteContent, message.noteTags);
    }

    return undefined;
}

export function registerPanelMessageHandler(panelId: string): void {
    joplin.views.panels.onMessage(panelId, handlePanelMessage);
}
