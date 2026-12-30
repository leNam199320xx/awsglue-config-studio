
import * as vscode from 'vscode';
import * as fs from 'fs/promises';
import type { JobConfig } from '../models/jobConfig';

export async function readConfigFile(
    filePath: string
): Promise<JobConfig> {
    const content = await fs.readFile(filePath, 'utf8');
    return JSON.parse(content) as JobConfig;
}

export async function loadConfig(): Promise<JobConfig | undefined> {
    const files = await vscode.window.showOpenDialog({
        canSelectMany: false,
        filters: {
            'JSON Config': ['json']
        }
    });

    if (!files?.length) return;

    try {
        const content = await fs.readFile(files[0].fsPath, 'utf8');
        return JSON.parse(content) as JobConfig;
    } catch (error) {
        vscode.window.showErrorMessage(
            `Cannot read config: ${String(error)}`
        );
        return;
    }
}
