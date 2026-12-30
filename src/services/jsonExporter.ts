
import type { JobConfig } from '../models/jobConfig';
import { validateConfig } from './configValidator';

export function exportConfig(config: JobConfig): string {
    const errors = validateConfig(config);

    if (errors.length)
        throw new Error(errors.join('\n'));

    const sourceInfor = config.source_infor.map(source => ({
        source_type: source.source_type,
        source_name: source.source_name,
        source_schema: source.schemaName,
        source_table: source.tableName,
        alias: source.alias,
        ordinalPosition: source.ordinalPosition,
        required_column: source.required_column,
        ...(source.fillter_predicate && {
            filter_predicate: source.fillter_predicate
        }),
        ...(source.joinCondition && {
            joinCondition: source.joinCondition
        }),
        ...(source.joinType && {
            joinType: source.joinType
        }),
        mappings: config.target_infor.mappings
            .filter(x => x.source_column === source.source_name)
            .map(mapping => ({
                source_column: mapping.source_column,
                target_column: mapping.target_column,
                ...(mapping.expr && { expr: mapping.expr }),
                ...(mapping.target_data_type && {
                    target_data_type: mapping.target_data_type
                }),
                ...(mapping.castFormat && {
                    castFormat: mapping.castFormat
                })
            }))
    }));

    const targetInfor = {
        target_type: config.target_infor.target_type,
        target_database: config.target_infor.target_database,
        target_table: config.target_infor.target_table,
        s3_location: config.target_infor.s3_location,
        remove_duplicate: config.target_infor.remove_duplicate,
        required_column: config.target_infor.required_column,
        mappings: config.target_infor.mappings.map(mapping => ({
            source_column: mapping.source_column,
            target_column: mapping.target_column,
            ...(mapping.expr && { expr: mapping.expr }),
            ...(mapping.target_data_type && {
                target_data_type: mapping.target_data_type
            }),
            ...(mapping.castFormat && {
                castFormat: mapping.castFormat
            })
        }))
    };

    return JSON.stringify({
        id: config.id,
        active: config.active,
        business_type: config.business_type,
        description: config.description,
        execution_order: config.execution_order,
        expected_records: config.expected_records,
        job_name: config.job_name,
        product_code: config.product_code,
        source_infor: sourceInfor,
        target_infor: targetInfor
    }, null, 4);
}
