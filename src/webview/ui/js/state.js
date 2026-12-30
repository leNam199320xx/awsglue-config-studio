export const state = {
    job: {
        id: '',
        active: true,
        businessType: '',
        description: '',
        executionOrder: 1,
        expectedRecords: 0,
        jobName: '',
        productCode: ''
    },
    sources: [],
    target: {
        targetType: '',
        targetDatabase: '',
        targetTable: '',
        s3Location: '',
        removeDuplicate: '',
        requiredColumn: [],
        columns: []
    },
    mappings: [],
    selection: {
        sourceId: null,
        sourceColumn: null,
        targetColumnId: null
    },
    targetMappings: [],
    parameter: null,
    rawConfig: null,
};

export function getSource(id) {
    return state.sources.find(item => item.id === id);
}

export function getTargetColumn(id) {
    return state.target.columns.find(item => item.id === id);
}

export function getMapping(sourceId, sourceColumn) {
    return state.mappings.find(
        item => item.sourceId === sourceId &&
                item.sourceColumn === sourceColumn
    );
}
