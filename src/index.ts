import { registerPanelMessageHandler } from './messaging';
import { pushThemeToPanel, updatePanelWithCurrentNote } from './notePanel';
import { panelState } from './panelState';
import { registerSettings } from './settings';

declare const joplin: any;

const SHELL_HTML = `<!DOCTYPE html>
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

async function createPanel(): Promise<void> {
    panelState.id = await joplin.views.panels.create('ai_tag_suggester_panel');
    console.info('[AI Tag Suggester] Panel created:', panelState.id);

    registerPanelMessageHandler(panelState.id);

    await joplin.views.panels.setHtml(panelState.id, SHELL_HTML);
    console.info('[AI Tag Suggester] Minimal HTML shell set');
    await joplin.views.panels.addScript(panelState.id, 'webview.js');
    console.info('[AI Tag Suggester] webview.js injected via addScript');
}

async function registerCommands(): Promise<void> {
    await joplin.commands.register({
        name: 'toggleTagSuggesterPanel',
        label: 'Toggle AI Tag Suggester',
        iconName: 'fas fa-tags',
        execute: async () => {
            const isVisible = await joplin.views.panels.visible(panelState.id);
            await joplin.views.panels.show(panelState.id, !isVisible);
        },
    });

    await joplin.views.menuItems.create('toggleTagSuggesterMenuItem', 'toggleTagSuggesterPanel', 'tools');
}

function watchTheme(): void {
    try {
        joplin.settings.onChange(async () => {
            await pushThemeToPanel(panelState.id, theme => { panelState.theme = theme; });
        });
    } catch (error) {
        console.warn('[AI Tag Suggester] settings.onChange could not be registered; theme will not follow host changes:', error);
    }
}

function watchNoteSelection(): void {
    joplin.workspace.onNoteSelectionChange(async () => {
        if (!panelState.ready) return;
        await updatePanelWithCurrentNote(panelState.id);
    });
}

joplin.plugins.register({
    onStart: async function () {
        console.info('AI Tag Suggester plugin initializing...');

        await registerSettings();
        await createPanel();
        await registerCommands();
        watchTheme();
        watchNoteSelection();

        if (panelState.ready) {
            await updatePanelWithCurrentNote(panelState.id);
        }
    },
});
