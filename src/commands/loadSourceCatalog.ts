
import * as vscode from 'vscode';
import { getSourceCatalog } from '../services/sourceSchemaCatalog';

export async function loadSourceCatalog(
    webview: vscode.Webview
): Promise<void> {
    try {
        const tables = await getSourceCatalog();

        webview.postMessage({
            command: 'sourceCatalogLoaded',
            tables
        });
    } catch (error) {
        vscode.window.showErrorMessage(String(error));
    }
}
