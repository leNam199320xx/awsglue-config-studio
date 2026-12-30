import * as fs from 'fs/promises';
import * as path from 'path';
import { getProjectPaths } from './projectSettings';

export interface ConfigFileInfo {
    name: string;
    filePath: string;
    productCode: string;
}

export async function getParameterFiles(): Promise<ConfigFileInfo[]> {
    const { parameterPath } = getProjectPaths();

    if (!parameterPath) {
        throw new Error('Chưa cấu hình awsGlueConfigStudio.parameterFolder.');
    }

    const entries = await fs.readdir(parameterPath, {
        withFileTypes: true
    });

    return entries
        .filter(entry =>
            entry.isFile() &&
            entry.name.toLowerCase().endsWith('.json')
        )
        .map(entry => ({
            name: entry.name,
            filePath: path.join(parameterPath, entry.name),
            productCode: path.parse(entry.name).name
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getConfigFiles(): Promise<ConfigFileInfo[]> {
    const { configPath } = getProjectPaths();

    if (!configPath) {
        throw new Error(
            'Hãy cấu hình awsGlueConfigStudio.configFolder trong Settings.'
        );
    }

    const entries = await fs.readdir(configPath, { withFileTypes: true });
    const result: ConfigFileInfo[] = [];

    for (const entry of entries) {
        if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.json')) {
            continue;
        }

        const filePath = path.join(configPath, entry.name);

        try {
            const content = JSON.parse(
                await fs.readFile(filePath, 'utf8')
            );

            result.push({
                name: entry.name,
                filePath,
                productCode: content.product_code || ''
            });
        } catch {
            // Bỏ qua JSON lỗi định dạng.
        }
    }

    return result.sort((a, b) => a.name.localeCompare(b.name));
}
