import { renderSources, setSourceCatalog, refreshSourceCatalog } from './sourcePanel.js';
import { renderLogic } from './logicPanel.js';
import { renderTarget } from './targetPanel.js';
import { buildJobConfig } from './jsonExporter.js';
import { validateJobConfig, validateEditorState } from './configValidator.js';
import { state } from './state.js';

import './events.js';

const vscode = acquireVsCodeApi();

function render() {
    renderSources();
    renderLogic();
    renderTarget();
}

function sendConfig(command) {
    const config = buildJobConfig();
    const result = validateJobConfig(config);
    if (!result.valid) {
        alert(result.errors.join('\n'));
        return;
    }

    const editorResult = validateEditorState(state);
    if (!editorResult.valid) {
        alert(editorResult.errors.join('\n'));
        return;
    }

    vscode.postMessage({ command, config });
}

function bindToolbar() {
    document.getElementById('btnLoad')?.addEventListener('click', () => {
        vscode.postMessage({ command: 'loadConfig' });
    });
    document.getElementById('btnSave')?.addEventListener('click', () => {
        sendConfig('saveConfig');
    });
    document.getElementById('btnPreview')?.addEventListener('click', () => {
        sendConfig('previewConfig');
    });
    document.getElementById('btnExport')?.addEventListener('click', () => {
        sendConfig('exportConfig');
    });
}

function bindEvents() {
    window.addEventListener('selectionChanged', renderLogic);
    window.addEventListener('sourcesChanged', render);
    window.addEventListener('configChanged', () => {
        refreshSourceCatalog();
        render();
    });
    window.addEventListener('mappingsChanged', render);
    window.addEventListener('targetChanged', render);

    window.addEventListener('sourceCatalogReady', event => {
        setSourceCatalog(event.detail);
    });
    window.addEventListener('distCatalogReady', event => {
        window.dispatchEvent(new CustomEvent('distCatalogChanged', {
            detail: event.detail
        }));
    });
}

document.addEventListener('DOMContentLoaded', () => {
    bindToolbar();
    bindEvents();
    render();
    // "ready" already loads both catalogs in the extension host.
    vscode.postMessage({ command: 'ready' });
});
