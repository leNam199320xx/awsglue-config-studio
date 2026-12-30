import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { JobConfig } from '../models/jobConfig';

export async function exportConfigFile(
    config: JobConfig,
    currentConfigPath?: string
): Promise<void> {
    const baseName = config.job_name
        ? String(config.job_name).replace(/[<>:"/\\|?*]/g, '_')
        : 'job-config';
    const fileName = `${baseName}.export.json`;

    const uri = await vscode.window.showSaveDialog({
        defaultUri: vscode.Uri.file(fileName),
        saveLabel: 'Export JSON',
        filters: {
            'JSON files': ['json']
        }
    });

    if (!uri) return;

    try {
        if (currentConfigPath &&
            path.resolve(uri.fsPath).toLowerCase() === path.resolve(currentConfigPath).toLowerCase()) {
            vscode.window.showWarningMessage(
                'Export JSON phải lưu thành file mới, không thể ghi đè file Config đang mở.'
            );
            return;
        }

        const content = JSON.stringify(config, null, 4);
        await fs.writeFile(uri.fsPath, content, { encoding: 'utf8', flag: 'wx' });

        await vscode.window.showInformationMessage(
            `Export JSON thành công: ${path.basename(uri.fsPath)}`
        );
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
            vscode.window.showWarningMessage(
                'File đã tồn tại. Hãy chọn một tên file mới để Export JSON.'
            );
            return;
        }
        vscode.window.showErrorMessage(
            `Không thể Export JSON: ${String(error)}`
        );
    }
}

export async function saveConfigFile(
    config: JobConfig,
    filePath: string
): Promise<void> {
    const content = JSON.stringify(config, null, 4);
    await fs.writeFile(filePath, content, 'utf8');
    await vscode.window.showInformationMessage(
        `Save thành công: ${path.basename(filePath)}`
    );
}
