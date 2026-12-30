
import * as fs from 'fs/promises';
import * as path from 'path';
import { getProjectPaths } from './projectSettings';

export interface SourceTableInfo {
    id: string;
    sourceType: string;
    sourceName: string;
    schemaName: string;
    tableName: string;
    columns: string[];
}

export async function getSourceCatalog(): Promise<SourceTableInfo[]> {
    const { configPath } = getProjectPaths();

    if (!configPath) {
        throw new Error('Chưa cấu hình projectPath.');
    }

    const entries = await fs.readdir(configPath, {
        withFileTypes: true
    });

    const tables = new Map<string, SourceTableInfo>();

    for (const entry of entries) {
        if (!entry.isFile() || !entry.name.endsWith('.json')) {
            continue;
        }

        try {
            const content = JSON.parse(
                await fs.readFile(
                    path.join(configPath, entry.name),
                    'utf8'
                )
            );

            for (const source of content.source_infor || []) {
                const schemaName = source.schemaName || '';
                const tableName = source.tableName || '';

                if (!tableName) continue;

                const id = `${source.source_type || ''}:${schemaName}:${tableName}`;
                const columns = String(source.required_column || '')
                    .split(',')
                    .map((x: string) => x.trim())
                    .filter(Boolean);

                const existing = tables.get(id);

                if (existing) {
                    existing.columns = [
                        ...new Set([...existing.columns, ...columns])
                    ];
                } else {
                    tables.set(id, {
                        id,
                        sourceType: source.source_type || '',
                        sourceName: source.source_name || '',
                        schemaName,
                        tableName,
                        columns
                    });
                }
            }
        } catch {
            // Bỏ qua file JSON không hợp lệ.
        }
    }

    return [...tables.values()].sort((a, b) =>
        a.tableName.localeCompare(b.tableName)
    );
}
