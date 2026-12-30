import * as vscode from 'vscode';
import { getDistFiles } from '../services/distCatalog';

export async function loadDistCatalog(
    webview: vscode.Webview
): Promise<void> {
    try {
        const files = await getDistFiles();

        webview.postMessage({
            command: 'distCatalogLoaded',
            files
        });
    } catch (error) {
        vscode.window.showErrorMessage(String(error));
    }
}