import * as vscode from 'vscode';
import { getConfigFiles } from '../services/sourceCatalog';
import { getProjectBundle } from '../services/projectCatalog';

export async function loadProject(
    webview: vscode.Webview
): Promise<void> {
    try {
        const files = await getConfigFiles();

        if (!files.length) {
            vscode.window.showWarningMessage('Không tìm thấy Job Config JSON.');
            return;
        }

        const selected = await vscode.window.showQuickPick(
            files.map(file => ({
                label: file.productCode || file.name,
                description: file.name,
                detail: file.filePath,
                filePath: file.filePath
            })),
            { placeHolder: 'Chọn Job Config' }
        );

        if (!selected) return;

        const bundle = await getProjectBundle(selected.filePath);

        await webview.postMessage({
            command: 'loadProject',
            bundle
        });

        vscode.window.showInformationMessage(
            `Đã nạp ${bundle.configName}`
        );
    } catch (error) {
        vscode.window.showErrorMessage(String(error));
    }
}