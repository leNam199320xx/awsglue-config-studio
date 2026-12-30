import { renderSources, setSourceCatalog, refreshSourceCatalog } from './sourcePanel.js';
import { renderLogic } from './logicPanel.js';
import { renderTarget } from './targetPanel.js';
import { buildJobConfig } from './jsonExporter.js';
import { validateJobConfig, validateEditorState } from './configValidator.js';
import { state } from './state.js';

import './events.js';

const vscode = acquireVsCodeApi();
let previewJson = '';

function render() {
    renderSources();
    renderLogic();
    renderTarget();
}

function getValidatedConfig() {
    const config = buildJobConfig();
    const result = validateJobConfig(config);
    if (!result.valid) {
        alert(result.errors.join('\n'));
        return null;
    }

    const editorResult = validateEditorState(state);
    if (!editorResult.valid) {
        alert(editorResult.errors.join('\n'));
        return null;
    }
    return config;
}

function sendConfig(command) {
    const config = getValidatedConfig();
    if (!config) return;
    vscode.postMessage({ command, config });
}

function escapeHtml(value) {
    return value.replace(/[&<>"]/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;'
    })[char]);
}

function highlightJson(json) {
    const escaped = escapeHtml(json);
    return escaped.replace(
        /"(?:\\.|[^"\\])*"|\\b(?:true|false|null)\\b|-?\\b\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?\\b/g,
        (token, offset, source) => {
            let type = 'json-number';
            if (token.startsWith('"')) {
                type = /^\\s*:/.test(source.slice(offset + token.length)) ? 'json-key' : 'json-string';
            } else if (token === 'true' || token === 'false') {
                type = 'json-boolean';
            } else if (token === 'null') {
                type = 'json-null';
            }
            return `<span class="${type}">${token}</span>`;
        }
    );
}

function openJsonPreview() {
    const config = getValidatedConfig();
    if (!config) return;

    previewJson = JSON.stringify(config, null, 4);
    const code = document.querySelector('#jsonPreviewCode code');
    const preview = document.getElementById('jsonPreview');
    const info = document.getElementById('jsonPreviewInfo');
    if (!code || !preview) return;

    code.innerHTML = highlightJson(previewJson);
    if (info) {
        info.textContent = `${previewJson.split('\n').length} lines · ${new Blob([previewJson]).size} bytes`;
    }
    preview.classList.remove('hidden');
    preview.setAttribute('aria-hidden', 'false');
}

function closeJsonPreview() {
    const preview = document.getElementById('jsonPreview');
    preview?.classList.add('hidden');
    preview?.setAttribute('aria-hidden', 'true');
}

function bindToolbar() {
    document.getElementById('btnLoad')?.addEventListener('click', () => {
        vscode.postMessage({ command: 'loadConfig' });
    });
    document.getElementById('btnSave')?.addEventListener('click', () => {
        sendConfig('saveConfig');
    });
    document.getElementById('btnPreview')?.addEventListener('click', openJsonPreview);
    document.getElementById('btnExport')?.addEventListener('click', () => {
        sendConfig('exportConfig');
    });
    document.getElementById('btnClosePreview')?.addEventListener('click', closeJsonPreview);
    document.getElementById('jsonPreview')?.addEventListener('click', event => {
        if (event.target.id === 'jsonPreview') closeJsonPreview();
    });
    document.getElementById('btnCopyJson')?.addEventListener('click', async () => {
        if (!previewJson) return;
        try {
            await navigator.clipboard.writeText(previewJson);
            vscode.postMessage({ command: 'notify', level: 'info', message: 'Đã copy JSON vào clipboard.' });
        } catch {
            alert('Không thể copy JSON. Hãy chọn và copy nội dung trong khung Preview.');
        }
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
    vscode.postMessage({ command: 'ready' });
});
