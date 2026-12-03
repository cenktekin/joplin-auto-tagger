export interface PanelState {
    id: string;
    ready: boolean;
    theme: unknown;
}

export const panelState: PanelState = {
    id: '',
    ready: false,
    theme: null,
};
