
import * as vscode from 'vscode';

import type { JobConfig } from '../models/jobConfig';

import { loadProject } from '../commands/loadProject';
import { loadSourceCatalog } from '../commands/loadSourceCatalog';
import { loadDistCatalog } from '../commands/loadDistCatalog';
import { getConfigFiles } from '../services/sourceCatalog';
import { exportConfigFile, saveConfigFile } from '../commands/exportConfig';

interface WebviewMessage {
    command: string;
    config?: JobConfig;
}

export async function handleWebviewMessage(
    webview: vscode.Webview,
    message: WebviewMessage,
    currentConfigPath?: string
): Promise<void> {
    try {
        switch (message.command) {
            case 'ready':
                await loadSourceCatalog(webview);
                await loadDistCatalog(webview);
                break;

            case 'loadConfig':
                await loadProject(webview);
                break;

            case 'getConfigFiles': {
                const files = await getConfigFiles();

                await webview.postMessage({
                    command: 'configFilesLoaded',
                    files
                });
                break;
            }

            case 'getSourceCatalog':
                await loadSourceCatalog(webview);
                break;

            case 'getDistCatalog':
                await loadDistCatalog(webview);
                break;

            case 'previewConfig':
                if (!message.config) break;

                const document = await vscode.workspace.openTextDocument({
                    language: 'json',
                    content: JSON.stringify(message.config, null, 4)
                });

                await vscode.window.showTextDocument(document, {
                    preview: true,
                    viewColumn: vscode.ViewColumn.Beside
                });
                break;

            case 'saveConfig':
                if (!message.config) {
                    vscode.window.showWarningMessage('Không có cấu hình để lưu.');
                    break;
                }
                if (!currentConfigPath) {
                    vscode.window.showWarningMessage(
                        'Hãy chọn một file trong Job Configs trước khi dùng Save. Dùng Export JSON để lưu thành file mới.'
                    );
                    break;
                }
                await saveConfigFile(message.config, currentConfigPath);
                break;

            case 'exportConfig':
                if (!message.config) {
                    vscode.window.showWarningMessage(
                        'Không có cấu hình để xuất.'
                    );
                    break;
                }

                await exportConfigFile(message.config);
                break;
        }
    } catch (error) {
        vscode.window.showErrorMessage(
            `AWS Glue Config Studio: ${String(error)}`
        );
    }
}
