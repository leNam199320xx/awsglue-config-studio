import * as fs from 'fs/promises';
import { getProjectPaths } from './projectSettings';

export interface SourceColumnInfo {
    name: string;
    dataType: string;
    ordinalPosition: number;
    nullable: boolean;
    characterMaximumLength: number | null;
    numericPrecision: number | null;
    numericScale: number | null;
}

export interface SourceTableInfo {
    id: string;
    sourceType: string;
    sourceName: string;
    schemaName: string;
    tableName: string;
    columns: SourceColumnInfo[];
}

function parseCsvLine(line: string): string[] {
    const values: string[] = [];
    let value = '';
    let quoted = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
            if (quoted && line[i + 1] === '"') {
                value += '"';
                i++;
            } else {
                quoted = !quoted;
            }
        } else if (char === ',' && !quoted) {
            values.push(value.trim());
            value = '';
        } else {
            value += char;
        }
    }

    values.push(value.trim());
    return values;
}

function toNumber(value: string | undefined): number | null {
    if (!value?.trim()) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

function parseDdlCsv(content: string): SourceTableInfo[] {
    const lines = content.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];

    const headers = parseCsvLine(lines[0]).map(value => value.toLowerCase());
    const index = (name: string) => headers.indexOf(name);
    const required = ['database_name', 'schema_name', 'table_name', 'column_name'];
    const missing = required.filter(name => index(name) < 0);

    if (missing.length) {
        throw new Error(`DDL CSV thiếu các cột: ${missing.join(', ')}`);
    }

    const tables = new Map<string, SourceTableInfo>();

    for (const line of lines.slice(1)) {
        const values = parseCsvLine(line);
        const get = (name: string) => {
            const position = index(name);
            return position < 0 ? '' : (values[position] || '');
        };

        const databaseName = get('database_name');
        const sourceName = get('schema_name');
        const tableName = get('table_name');
        const columnName = get('column_name');
        if (!databaseName || !sourceName || !tableName || !columnName) continue;

        const id = `${databaseName}:${sourceName}:${tableName}`;
        let table = tables.get(id);

        if (!table) {
            table = {
                id,
                sourceType: '',
                sourceName,
                schemaName: databaseName,
                tableName,
                columns: []
            };
            tables.set(id, table);
        }

        table.columns.push({
            name: columnName,
            dataType: get('data_type'),
            ordinalPosition: toNumber(get('ordinal_position')) || table.columns.length + 1,
            nullable: get('is_nullable').toUpperCase() === 'YES',
            characterMaximumLength: toNumber(get('character_maximum_length')),
            numericPrecision: toNumber(get('numeric_precision')),
            numericScale: toNumber(get('numeric_scale'))
        });
    }

    for (const table of tables.values()) {
        table.columns.sort((a, b) => a.ordinalPosition - b.ordinalPosition);
    }

    return [...tables.values()].sort((a, b) =>
        a.schemaName.localeCompare(b.schemaName) ||
        a.sourceName.localeCompare(b.sourceName) ||
        a.tableName.localeCompare(b.tableName)
    );
}

export async function getSourceCatalog(): Promise<SourceTableInfo[]> {
    const { ddlCatalogPath } = getProjectPaths();

    if (!ddlCatalogPath) {
        throw new Error(
            'Hãy cấu hình awsGlueConfigStudio.ddlCatalogPath trong Settings.'
        );
    }

    try {
        const content = await fs.readFile(ddlCatalogPath, 'utf8');
        return parseDdlCsv(content);
    } catch (error) {
        throw new Error(
            `Không thể đọc DDL Source Catalog tại "${ddlCatalogPath}": ${String(error)}`
        );
    }
}
