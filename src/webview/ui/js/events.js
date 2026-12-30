import { state } from './state.js';

const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

function dispatch(name, detail) {
    window.dispatchEvent(new CustomEvent(name, { detail }));
}

function splitColumns(value) {
    if (Array.isArray(value)) return value;
    if (typeof value !== 'string') return [];
    return value.split(',').map(item => item.trim()).filter(Boolean);
}

function normalizeSource(source = {}, index = 0) {
    const requiredColumns = splitColumns(source.required_column);
    const mappings = Array.isArray(source.mappings) ? source.mappings : [];
    const mappingColumns = mappings.map(item => item.source_column).filter(Boolean);
    const columnNames = [...new Set([...requiredColumns, ...mappingColumns])];

    return {
        id: crypto.randomUUID(),
        ordinalPosition: Number(source.ordinalPosition) || index + 1,
        sourceType: source.source_type || '',
        sourceName: source.source_name || '',
        sourceSchema: source.schemaName || '',
        sourceTable: source.tableName || '',
        alias: source.alias || '',
        joinType: source.joinType || '',
        joinCondition: source.joinCondition || '',
        filterPredicate: source.fillter_predicate || '',
        pushDownPredicate: source.push_down_predicate || '',
        requiredColumn: requiredColumns,
        columns: columnNames.map(name => ({
            name,
            dataType: '',
            selected: requiredColumns.includes(name)
        })),
        sourceMappings: mappings.filter(mapping =>
            mapping.type === 'pivot' || !mapping.source_column || !mapping.target_column
        ).map(mapping => ({
            ...mapping,
            sourceColumn: mapping.source_column || '',
            targetColumn: mapping.target_column || '',
            targetDataType: mapping.target_data_type || '',
            literal: hasOwn(mapping, 'literal') ? mapping.literal : undefined,
            raw: { ...mapping }
        })),
        raw: { ...source }
    };
}

function normalizeTarget(target = {}) {
    const requiredColumns = splitColumns(target.required_column);
    const mappings = Array.isArray(target.mappings) ? target.mappings : [];
    const mappingColumns = mappings.map(item => item.target_column).filter(Boolean);
    const columnNames = [...new Set([...requiredColumns, ...mappingColumns])];

    return {
        targetType: target.target_type || '',
        targetDatabase: target.target_database || '',
        targetTable: target.target_table || '',
        s3Location: target.s3_location || '',
        removeDuplicate: target.remove_duplicate || '',
        requiredColumn: requiredColumns,
        columns: columnNames.map(name => {
            const mapping = mappings.find(item => item.target_column === name);
            return {
                id: crypto.randomUUID(),
                name,
                dataType: mapping?.target_data_type || '',
                required: requiredColumns.includes(name)
            };
        }),
        raw: { ...target }
    };
}

function normalizeSourceMappings(sources) {
    state.mappings = [];
    sources.forEach(source => {
        (Array.isArray(source.raw.mappings) ? source.raw.mappings : []).forEach(raw => {
            if (raw.type === 'pivot' || !raw.source_column || !raw.target_column) return;
            const target = state.target.columns.find(item => item.name === raw.target_column);
            state.mappings.push({
                id: crypto.randomUUID(),
                sourceId: source.id,
                sourceColumn: raw.source_column,
                targetColumnId: target?.id || '',
                targetColumn: raw.target_column,
                expr: raw.expr || '',
                literal: hasOwn(raw, 'literal') ? raw.literal : undefined,
                targetDataType: raw.target_data_type || '',
                castFormat: raw.castFormat || '',
                raw: { ...raw }
            });
        });
    });
}

function normalizeTargetMappings(target) {
    state.targetMappings = [];
    (Array.isArray(target.raw.mappings) ? target.raw.mappings : []).forEach(raw => {
        if (!raw.target_column) return;
        const column = state.target.columns.find(item => item.name === raw.target_column);
        let sourceMatches = state.sources.filter(item =>
            item.columns.some(sourceColumn => sourceColumn.name === raw.source_column)
        );

        // If the column is not present in any Source metadata, expose it
        // under every Source so the user can explicitly choose the owner.
        // Never infer a Source when multiple candidates are possible.
        if (!sourceMatches.length && raw.source_column) {
            state.sources.forEach(item => {
                if (!item.columns.some(column => column.name === raw.source_column)) {
                    item.columns.push({
                        name: raw.source_column,
                        dataType: '',
                        selected: item.requiredColumn.includes(raw.source_column)
                    });
                }
            });
            sourceMatches = state.sources.filter(item =>
                item.columns.some(sourceColumn => sourceColumn.name === raw.source_column)
            );
        }

        const source = sourceMatches.length === 1 ? sourceMatches[0] : undefined;
        state.targetMappings.push({
            id: crypto.randomUUID(),
            sourceId: source?.id || '',
            source_column: raw.source_column || '',
            expr: raw.expr || '',
            literal: hasOwn(raw, 'literal') ? raw.literal : undefined,
            target_column: raw.target_column,
            target_data_type: raw.target_data_type || column?.dataType || '',
            castFormat: raw.castFormat || '',
            raw: { ...raw }
        });
    });
}

function normalizeJob(config = {}) {
    return {
        id: config.id || '',
        active: config.active !== false,
        businessType: config.business_type || '',
        description: config.description || '',
        executionOrder: Number(config.execution_order) || 1,
        expectedRecords: Number(config.expected_records) || 0,
        jobName: config.job_name || '',
        productCode: config.product_code || '',
        lastRuntime: config.last_runtime || '',
        lastSuccessTime: config.last_success_time || '',
        updateTime: config.update_time || '',
        raw: { ...config }
    };
}

function syncJobFields() {
    const fields = {
        jobName: state.job.jobName,
        productCode: state.job.productCode,
        businessType: state.job.businessType,
        executionOrder: state.job.executionOrder,
        jobActive: state.job.active
    };
    Object.entries(fields).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (!element) return;
        if (element.type === 'checkbox') element.checked = Boolean(value);
        else element.value = value ?? '';
    });
}

function bindJobFields() {
    const bindings = {
        jobName: 'jobName',
        productCode: 'productCode',
        businessType: 'businessType',
        executionOrder: 'executionOrder'
    };
    Object.entries(bindings).forEach(([id, key]) => {
        const element = document.getElementById(id);
        if (!element || element.dataset.bound) return;
        element.dataset.bound = 'true';
        element.addEventListener('change', () => {
            state.job[key] = key === 'executionOrder' ? Number(element.value) || 1 : element.value;
            dispatch('jobChanged');
        });
    });
    const active = document.getElementById('jobActive');
    if (active && !active.dataset.bound) {
        active.dataset.bound = 'true';
        active.addEventListener('change', () => {
            state.job.active = active.checked;
            dispatch('jobChanged');
        });
    }
}

function loadProject(payload = {}) {
    // Extension Host sends { command: 'loadProject', bundle: { configName, config, parameter } }.
    // Also accept a raw config object for direct tests or future callers.
    const bundle = payload.bundle && typeof payload.bundle === 'object'
        ? payload.bundle
        : payload;
    const config = bundle.config || bundle.jobConfig ||
        payload.config || payload.jobConfig ||
        (payload.command ? null : payload);

    if (!config || typeof config !== 'object' || Array.isArray(config)) {
        dispatch('error', 'Cấu hình JSON không hợp lệ hoặc không có dữ liệu config.');
        return;
    }

    state.rawConfig = structuredClone(config);
    state.job = normalizeJob(config);
    state.sources = (Array.isArray(config.source_infor) ? config.source_infor : [])
        .map(normalizeSource);
    state.target = normalizeTarget(config.target_infor || {});
    state.parameter = bundle.parameter ?? payload.parameter ?? null;
    state.selection = { sourceId: null, sourceColumn: null, targetColumnId: null };

    normalizeSourceMappings(state.sources);
    normalizeTargetMappings(state.target);
    syncJobFields();
    dispatch('configChanged', { configName: bundle.configName || '' });
}

function handleMessage(message = {}) {
    switch (message.command) {
        case 'loadProject': loadProject(message); break;
        case 'sourceCatalogLoaded': dispatch('sourceCatalogReady', message.tables || []); break;
        case 'distCatalogLoaded': dispatch('distCatalogReady', message.files || []); break;
        case 'configFilesLoaded': dispatch('configFilesReady', message.files || []); break;
        case 'error': dispatch('appError', message.message || 'Đã xảy ra lỗi.'); break;
    }
}

function initialize() {
    bindJobFields();
    window.addEventListener('message', event => handleMessage(event.data));
}

initialize();

export { loadProject, normalizeSource, normalizeTarget, normalizeJob, syncJobFields };
