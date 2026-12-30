
import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import type { JobConfig } from '../models/jobConfig';

export async function exportConfigFile(
    config: JobConfig
): Promise<void> {
    const fileName = config.job_name
        ? `${config.job_name}.json`
        : 'job-config.json';

    const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(fileName),
        saveLabel: 'Export JSON',
        filters: {
            'JSON files': ['json']
        }
    });

    if (!uri) return;

    try {
        const content = JSON.stringify(config, null, 4);

        await fs.writeFile(uri.fsPath, content, 'utf8');

        vscode.window.showInformationMessage(
            `Đã xuất cấu hình: ${uri.fsPath}`
        );
    } catch (error) {
        vscode.window.showErrorMessage(
            `Không thể xuất JSON: ${String(error)}`
        );
    }
}

export async function saveConfigFile(
    config: JobConfig,
    filePath: string
): Promise<void> {
    const content = JSON.stringify(config, null, 4);
    await fs.writeFile(filePath, content, 'utf8');
    vscode.window.showInformationMessage(
        `Đã lưu cấu hình: ${filePath}`
    );
}
