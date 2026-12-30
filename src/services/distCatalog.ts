import * as fs from 'fs/promises';
import * as path from 'path';
import { getProjectPaths } from './projectSettings';

export interface DistFileInfo {
    name: string;
    group: string;
    filePath: string;
    relativePath: string;
}

export async function getDistFiles(): Promise<DistFileInfo[]> {
    const { distPath } = getProjectPaths();

    if (!distPath) {
        throw new Error(
            'Hãy cấu hình thư mục dist trong Settings.'
        );
    }

    const result: DistFileInfo[] = [];

    for (const group of ['jobs', 'pkgs'] as const) {
        const folder = path.join(distPath, group);

        let entries;

        try {
            entries = await fs.readdir(folder, { withFileTypes: true });
        } catch {
            continue;
        }

        for (const entry of entries) {
            if (!entry.isFile() || !entry.name.endsWith('.py')) continue;

            result.push({
                name: entry.name,
                group,
                filePath: path.join(folder, entry.name),
                relativePath: path.join(group, entry.name)
            });
        }
    }

    return result.sort((a, b) =>
        a.relativePath.localeCompare(b.relativePath)
    );
}