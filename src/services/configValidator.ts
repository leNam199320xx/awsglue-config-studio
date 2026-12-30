
import type { JobConfig } from '../models/jobConfig';

export function validateConfig(config: JobConfig): string[] {
    const errors: string[] = [];

    if (!config.id?.trim())
        errors.push('Job ID is required.');

    if (!config.product_code?.trim())
        errors.push('Product Code is required.');

    if (!config.job_name?.trim())
        errors.push('Job Name is required.');

    if (!config.source_infor?.length)
        errors.push('At least one source table is required.');

    if (!config.target_infor?.target_table?.trim())
        errors.push('Target table is required.');

    const targetNames = new Set<string>();

    for (const column of config.target_infor?.mappings || []) {
        if (!column.target_column.trim()) {
            errors.push('Target column name cannot be empty.');
            continue;
        }

        const name = column.target_column.toLowerCase();

        if (targetNames.has(name))
            errors.push(`Duplicate target column: ${column.target_column}`);

        targetNames.add(name);
    }

    for (const mapping of config.target_infor?.mappings || []) {
        if (!config.source_infor.some(x => x.source_name === mapping.source_column))
            errors.push(`Source not found for mapping ${mapping.source_column}.`);

        if (!config.target_infor.mappings.some(
            x => x.target_column === mapping.target_column
        )) {
            errors.push(`Target column not found for mapping ${mapping.target_column}.`);
        }
    }

    return [...new Set(errors)];
}
