
import { state } from './state.js';

function createId() {
    return crypto.randomUUID();
}

function notify() {
    window.dispatchEvent(new Event('mappingsChanged'));
}

function getMapping(sourceId, sourceColumn) {
    return state.mappings.find(mapping =>
        mapping.sourceId === sourceId &&
        mapping.sourceColumn === sourceColumn
    );
}

function getMappingById(id) {
    return state.mappings.find(mapping => mapping.id === id);
}

function createMapping(sourceId, sourceColumn, targetColumnId = '') {
    const existing = getMapping(sourceId, sourceColumn);

    if (existing) return existing;

    const target = state.target.columns.find(
        column => column.id === targetColumnId
    );

    const mapping = {
        id: createId(),
        sourceId,
        sourceColumn,
        targetColumnId,
        targetColumn: target?.name || '',
        expr: '',
        literal: undefined,
        targetDataType: target?.dataType || '',
        castFormat: '',
        raw: {}
    };

    state.mappings.push(mapping);
    notify();

    return mapping;
}

function updateMapping(id, changes = {}) {
    const mapping = getMappingById(id);

    if (!mapping) return null;

    const allowedFields = [
        'sourceColumn',
        'targetColumnId',
        'targetColumn',
        'expr',
        'literal',
        'targetDataType',
        'castFormat'
    ];

    allowedFields.forEach(key => {
        if (Object.hasOwn(changes, key)) {
            mapping[key] = changes[key];
        }
    });

    if (mapping.targetColumnId) {
        const target = state.target.columns.find(
            column => column.id === mapping.targetColumnId
        );

        if (target) {
            mapping.targetColumn = target.name;
        }
    }

    notify();
    return mapping;
}

function removeMapping(id) {
    const index = state.mappings.findIndex(
        mapping => mapping.id === id
    );

    if (index === -1) return false;

    state.mappings.splice(index, 1);
    notify();

    return true;
}

function removeSourceMappings(sourceId) {
    const before = state.mappings.length;

    state.mappings = state.mappings.filter(
        mapping => mapping.sourceId !== sourceId
    );

    const changed = before !== state.mappings.length;

    if (changed) notify();

    return changed;
}

function removeTargetColumnMappings(targetColumnId) {
    const before = state.mappings.length;

    state.mappings = state.mappings.filter(
        mapping => mapping.targetColumnId !== targetColumnId
    );

    const changed = before !== state.mappings.length;

    if (changed) notify();

    return changed;
}

function renameSourceTargetMapping(oldName, newName) {
    let changed = false;

    state.mappings.forEach(mapping => {
        if (mapping.targetColumn === oldName) {
            mapping.targetColumn = newName;
            changed = true;
        }
    });

    if (changed) notify();

    return changed;
}

function renameSourceColumnMapping(sourceId, oldName, newName) {
    let changed = false;

    state.mappings.forEach(mapping => {
        if (
            mapping.sourceId === sourceId &&
            mapping.sourceColumn === oldName
        ) {
            mapping.sourceColumn = newName;
            changed = true;
        }
    });

    if (changed) notify();

    return changed;
}

function getMappingsBySource(sourceId) {
    return state.mappings.filter(
        mapping => mapping.sourceId === sourceId
    );
}

function getMappingsByTarget(targetColumnId) {
    return state.mappings.filter(
        mapping => mapping.targetColumnId === targetColumnId
    );
}

function clearMappings() {
    if (!state.mappings.length) return;

    state.mappings = [];
    notify();
}

export {
    getMapping,
    getMappingById,
    createMapping,
    updateMapping,
    removeMapping,
    removeSourceMappings,
    removeTargetColumnMappings,
    renameSourceTargetMapping,
    renameSourceColumnMapping,
    getMappingsBySource,
    getMappingsByTarget,
    clearMappings
};
