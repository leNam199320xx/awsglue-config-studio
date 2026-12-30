
import { state } from './state.js';

const hasOwn = (obj, key) =>
    Object.prototype.hasOwnProperty.call(obj, key);

function clone(value) {
    return value == null
        ? value
        : JSON.parse(JSON.stringify(value));
}

function splitColumns(value) {
    if (Array.isArray(value)) return value;

    if (typeof value !== 'string') return [];

    return value
        .split(',')
        .map(item => item.trim())
        .filter(Boolean);
}

function cleanObject(value) {
    const result = { ...value };

    const internalFields = [
        'id',
        'raw',
        'sourceId',
        'targetColumnId',
        'sourceColumn',
        'targetColumn',
        'targetDataType',
        'sourceType',
        'sourceName',
        'schemaName',
        'tableName',
        'requiredColumn',
        'columns',
        'sourceMappings'
    ];

    internalFields.forEach(key => delete result[key]);

    return result;
}

function resolveMappingType(mapping) {
    if (mapping.type === 'pivot') return 'pivot';

    if (hasOwn(mapping, 'literal') &&
        mapping.literal !== undefined) {
        return 'literal';
    }

    if (mapping.expr) return 'expr';

    return 'source';
}

function exportMapping(mapping, original = {}) {
    const result = {
        ...clone(original),
        ...cleanObject(mapping)
    };

    const type = resolveMappingType(mapping);

    delete result.sourceColumn;
    delete result.targetColumn;
    delete result.targetDataType;
    delete result.sourceId;
    delete result.targetColumnId;
    delete result.raw;

    if (type === 'pivot') {
        result.type = 'pivot';

        delete result.source_column;
        delete result.expr;
        delete result.literal;
        delete result.target_column;
        delete result.target_data_type;
        delete result.castFormat;

        return result;
    }

    delete result.type;

    if (type === 'source') {
        result.source_column = mapping.sourceColumn || '';
        delete result.expr;
        delete result.literal;
    }

    if (type === 'expr') {
        result.expr = mapping.expr;
        delete result.source_column;
        delete result.literal;
    }

    if (type === 'literal') {
        result.literal = mapping.literal;
        delete result.source_column;
        delete result.expr;
    }

    if (mapping.targetColumn) {
        result.target_column = mapping.targetColumn;
    }

    if (mapping.targetDataType) {
        result.target_data_type = mapping.targetDataType;
    } else {
        delete result.target_data_type;
    }

    if (mapping.castFormat) {
        result.castFormat = mapping.castFormat;
    } else {
        delete result.castFormat;
    }

    return result;
}

function exportSourceMappings(source) {
    const result = [];
    const seen = new Set();

    const add = mapping => {
        const key = JSON.stringify({
            type: mapping.type || '',
            source_column: mapping.source_column || '',
            target_column: mapping.target_column || '',
            expr: mapping.expr || '',
            literal: hasOwn(mapping, 'literal')
                ? mapping.literal
                : null
        });

        if (seen.has(key)) return;

        seen.add(key);
        result.push(mapping);
    };

    (source.sourceMappings || []).forEach(mapping => {
        const original = mapping.raw || {};

        add(exportMapping(mapping, original));
    });

    state.mappings
        .filter(mapping => mapping.sourceId === source.id)
        .forEach(mapping => {
            add(exportMapping(mapping, mapping.raw || {}));
        });

    return result;
}

function exportSource(source) {
    const original = clone(source.raw || {});

    const result = {
        ...original,
        ordinalPosition: Number(source.ordinalPosition) || 1,
        required_column: (source.requiredColumn || []).join(','),
        schemaName: source.schemaName || '',
        source_name: source.sourceName || '',
        source_type: source.sourceType || '',
        tableName: source.tableName || '',
        mappings: exportSourceMappings(source)
    };

    if (source.alias || hasOwn(original, 'alias')) {
        result.alias = source.alias || '';
    }

    if (source.joinType || hasOwn(original, 'joinType')) {
        result.joinType = source.joinType || '';
    }

    if (source.joinCondition || hasOwn(original, 'joinCondition')) {
        result.joinCondition = source.joinCondition || '';
    }

    if (
        source.filterPredicate ||
        hasOwn(original, 'fillter_predicate')
    ) {
        result.fillter_predicate = source.filterPredicate || '';
    }

    if (
        source.pushDownPredicate ||
        hasOwn(original, 'push_down_predicate')
    ) {
        result.push_down_predicate = source.pushDownPredicate || '';
    }

    return result;
}

function exportTargetMappings() {
    const sourceMappings = state.mappings
        .map(mapping => exportMapping(mapping, mapping.raw || {}));

    const targetMappings = state.targetMappings
        .map(mapping => exportMapping({
            ...mapping,
            sourceColumn: mapping.source_column || '',
            targetColumn: mapping.target_column || '',
            targetDataType: mapping.target_data_type || ''
        }, mapping.raw || {}));

    const result = [];
    const seen = new Set();

    [...sourceMappings, ...targetMappings].forEach(mapping => {
        const key = JSON.stringify({
            source_column: mapping.source_column || '',
            target_column: mapping.target_column || '',
            expr: mapping.expr || '',
            literal: hasOwn(mapping, 'literal')
                ? mapping.literal
                : null,
            type: mapping.type || ''
        });

        if (seen.has(key)) return;

        seen.add(key);
        result.push(mapping);
    });

    return result;
}

function exportTarget() {
    const original = clone(state.target.raw || {});

    const result = {
        ...original,
        mappings: exportTargetMappings(),
        remove_duplicate: state.target.removeDuplicate || '',
        required_column: (state.target.columns || [])
            .filter(column => column.required)
            .map(column => column.name)
            .join(','),
        target_database: state.target.targetDatabase || '',
        target_table: state.target.targetTable || '',
        target_type: state.target.targetType || ''
    };

    if (
        state.target.s3Location ||
        hasOwn(original, 's3_location')
    ) {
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
    const config = buildJobConfig();

    return JSON.stringify(
        config,
        null,
        pretty ? 4 : 0
    );
}

export {
    buildJobConfig,
    exportJson,
    exportSource,
    exportTarget,
    exportMapping
};
