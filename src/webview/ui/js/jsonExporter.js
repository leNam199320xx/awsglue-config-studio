import { state } from './state.js';

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
function clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
}
function cleanObject(value) {
    const result = { ...value };
    [
        'id', 'raw', 'sourceId', 'targetColumnId', 'sourceColumn',
        'targetColumn', 'targetDataType', 'sourceResolutionPending', 'sourceType', 'sourceName',
        'sourceSchema', 'sourceTable', 'requiredColumn', 'columns',
        'sourceMappings'
    ].forEach(key => delete result[key]);
    return result;
}
function resolveMappingType(mapping) {
    if (mapping.type === 'pivot') return 'pivot';
    if (hasOwn(mapping, 'literal') && mapping.literal !== undefined) return 'literal';
    if (mapping.expr) return 'expr';
    return 'source';
}
function exportMapping(mapping, original = {}) {
    const result = { ...clone(original), ...cleanObject(mapping) };
    const type = resolveMappingType(mapping);

    ['sourceColumn', 'targetColumn', 'targetDataType', 'sourceId', 'targetColumnId', 'raw']
        .forEach(key => delete result[key]);

    if (type === 'pivot') {
        result.type = 'pivot';
        ['source_column', 'expr', 'literal', 'target_column', 'target_data_type', 'castFormat']
            .forEach(key => delete result[key]);
        return result;
    }

    delete result.type;
    if (type === 'source') {
        result.source_column = mapping.sourceColumn || '';
        delete result.expr;
        delete result.literal;
    } else if (type === 'expr') {
        result.expr = mapping.expr;
        delete result.source_column;
        delete result.literal;
    } else {
        result.literal = mapping.literal;
        delete result.source_column;
        delete result.expr;
    }

    if (mapping.targetColumn) result.target_column = mapping.targetColumn;
    if (mapping.targetDataType) result.target_data_type = mapping.targetDataType;
    else delete result.target_data_type;
    if (mapping.castFormat) result.castFormat = mapping.castFormat;
    else delete result.castFormat;
    return result;
}

function exportSourceMappings(source) {
    const result = [];
    (source.sourceMappings || []).forEach(mapping => {
        result.push(exportMapping(mapping, mapping.raw || {}));
    });
    state.mappings
        .filter(mapping => mapping.sourceId === source.id)
        .forEach(mapping => result.push(exportMapping(mapping, mapping.raw || {})));
    return result;
}

function exportSource(source) {
    const original = clone(source.raw || {});
    const result = {
        ...original,
        ordinalPosition: Number(source.ordinalPosition) || 1,
        required_column: (source.requiredColumn || []).join(','),
        schemaName: source.sourceSchema || '',
        source_name: source.sourceName || '',
        source_type: source.sourceType || '',
        tableName: source.sourceTable || '',
        mappings: exportSourceMappings(source)
    };

    if (source.alias || hasOwn(original, 'alias')) result.alias = source.alias || '';
    if (source.joinType || hasOwn(original, 'joinType')) result.joinType = source.joinType || '';
    if (source.joinCondition || hasOwn(original, 'joinCondition')) {
        result.joinCondition = source.joinCondition || '';
    }
    if (source.filterPredicate || hasOwn(original, 'fillter_predicate')) {
        result.fillter_predicate = source.filterPredicate || '';
    }
    if (source.pushDownPredicate || hasOwn(original, 'push_down_predicate')) {
        result.push_down_predicate = source.pushDownPredicate || '';
    }
    return result;
}

// target_infor.mappings is a separate JSON scope. Never copy source_infor mappings here.
function exportTargetMappings() {
    return state.targetMappings.map(mapping => exportMapping({
        ...mapping,
        sourceColumn: mapping.source_column || '',
        targetColumn: mapping.target_column || '',
        targetDataType: mapping.target_data_type || ''
    }, mapping.raw || {}));
}

function exportTarget() {
    const original = clone(state.target.raw || {});
    const requiredColumns = (state.target.columns || [])
        .filter(column => column.required)
        .map(column => column.name);

    const result = {
        ...original,
        mappings: exportTargetMappings(),
        remove_duplicate: state.target.removeDuplicate || '',
        required_column: requiredColumns.join(','),
        target_database: state.target.targetDatabase || '',
        target_table: state.target.targetTable || '',
        target_type: state.target.targetType || ''
    };

    if (state.target.s3Location || hasOwn(original, 's3_location')) {
        result.s3_location = state.target.s3Location || '';
    }
    return result;
}

function buildJobConfig() {
    const original = clone(state.rawConfig || {});
    return {
        ...original,
        id: state.job.id || '',
        active: Boolean(state.job.active),
        business_type: state.job.businessType || '',
        description: state.job.description || '',
        execution_order: Number(state.job.executionOrder) || 1,
        expected_records: Number(state.job.expectedRecords) || 0,
        job_name: state.job.jobName || '',
        product_code: state.job.productCode || '',
        source_infor: (state.sources || []).map(exportSource),
        target_infor: exportTarget()
    };
}
function exportJson(pretty = true) {
    return JSON.stringify(buildJobConfig(), null, pretty ? 4 : 0);
}
export { buildJobConfig, exportJson, exportSource, exportTarget, exportMapping };
