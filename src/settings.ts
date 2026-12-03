import { SettingItemType } from 'api/types';

declare const joplin: any;

export const SETTINGS_SECTION = 'aiTagSuggesterSection';

export async function registerSettings(): Promise<void> {
    try {
        await joplin.settings.registerSection(SETTINGS_SECTION, {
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
            section: SETTINGS_SECTION,
            public: true,
            label: 'Output Language',
            description: 'Language for generated tags (e.g., English, Traditional Chinese, Turkish).',
        },
    });
    console.info('[AI Tag Suggester] Settings registered successfully');
}

export async function getOutputLanguage(): Promise<string> {
    return (await joplin.settings.value('outputLanguage')) || 'English';
}
