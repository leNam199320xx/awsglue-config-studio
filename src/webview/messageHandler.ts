import * as vscode from 'vscode';

import type { JobConfig } from '../models/jobConfig';

import { loadProject } from '../commands/loadProject';
import { loadSourceCatalog } from '../commands/loadSourceCatalog';
import { getConfigFiles } from '../services/sourceCatalog';
import { exportConfigFile, saveConfigFile } from '../commands/exportConfig';

interface WebviewMessage {
    command: string;
    config?: JobConfig;
    level?: 'info' | 'warning' | 'error';
    message?: string;
}

export async function handleWebviewMessage(
    webview: vscode.Webview,
    message: WebviewMessage,
    currentConfigPath?: string
): Promise<void> {
    try {
        switch (message.command) {
            case 'notify':
                if (message.level === 'warning') {
                    await vscode.window.showWarningMessage(message.message || '');
                } else if (message.level === 'error') {
                    await vscode.window.showErrorMessage(message.message || '');
                } else {
                    await vscode.window.showInformationMessage(message.message || '');
                }
                break;
            case 'ready':
                await loadSourceCatalog(webview);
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

            case 'saveConfig':
                if (!message.config) {
                    await vscode.window.showWarningMessage('Không có cấu hình để lưu.');
                    break;
                }
                if (!currentConfigPath) {
                    await vscode.window.showWarningMessage(
                        'Hãy chọn một file trong Job Configs trước khi dùng Save. Dùng Export JSON để lưu thành file mới.'
                    );
                    break;
                }
                await saveConfigFile(message.config, currentConfigPath);
                break;

            case 'exportConfig':
                if (!message.config) {
                    await vscode.window.showWarningMessage('Không có cấu hình để xuất.');
                    break;
                }
                await exportConfigFile(message.config, currentConfigPath);
                break;
        }
    } catch (error) {
        await vscode.window.showErrorMessage(
            `AWS Glue Config Studio: ${String(error)}`
        );
    }
}
