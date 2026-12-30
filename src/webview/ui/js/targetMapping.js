
import { state } from './state.js';

function createId() {
    return crypto.randomUUID();
}

function notify() {
    window.dispatchEvent(new Event('mappingsChanged'));
}

function getTargetMapping(targetColumn) {
    return state.targetMappings.find(
        mapping => mapping.target_column === targetColumn
    );
}

function getTargetMappingById(id) {
    return state.targetMappings.find(
        mapping => mapping.id === id
    );
}

function addTargetMapping(targetColumn) {
    const existing = getTargetMapping(targetColumn);

    if (existing) return existing;

    const column = state.target.columns.find(
        item => item.name === targetColumn
    );

    const mapping = {
        id: createId(),
        sourceId: '',
        source_column: '',
        expr: '',
        literal: undefined,
        target_column: targetColumn,
        target_data_type: column?.dataType || '',
        castFormat: '',
        raw: {}
    };

    state.targetMappings.push(mapping);
    notify();

    return mapping;
}

function updateTargetMapping(id, changes = {}) {
    const mapping = getTargetMappingById(id);

    if (!mapping) return null;

    const allowedFields = [
        'sourceId',
        'source_column',
        'expr',
        'literal',
        'target_column',
        'target_data_type',
        'castFormat'
    ];

    allowedFields.forEach(key => {
        if (Object.hasOwn(changes, key)) {
            mapping[key] = changes[key];
        }
    });

    if (Object.hasOwn(changes, 'sourceId')) {
        mapping.sourceResolutionPending = false;
    }

    notify();

    return mapping;
}

function removeTargetMapping(id) {
    const index = state.targetMappings.findIndex(
        mapping => mapping.id === id
    );

    if (index === -1) return false;

    state.targetMappings.splice(index, 1);
    notify();

    return true;
}

function renameTargetMapping(oldName, newName) {
    let changed = false;

    state.targetMappings.forEach(mapping => {
        if (mapping.target_column === oldName) {
            mapping.target_column = newName;
            changed = true;
        }
    });

    if (changed) notify();

    return changed;
}

function removeTargetColumnMapping(targetColumn) {
    const before = state.targetMappings.length;

    state.targetMappings = state.targetMappings.filter(
        mapping => mapping.target_column !== targetColumn
    );

    const changed = before !== state.targetMappings.length;

    if (changed) notify();

    return changed;
}

function getTargetMappingsBySource(sourceId) {
    return state.targetMappings.filter(
        mapping => mapping.sourceId === sourceId
    );
}

function clearTargetMappings() {
    if (!state.targetMappings.length) return;

    state.targetMappings = [];
    notify();
}

export {
    getTargetMapping,
    getTargetMappingById,
    addTargetMapping,
    updateTargetMapping,
    removeTargetMapping,
    renameTargetMapping,
    removeTargetColumnMapping,
    getTargetMappingsBySource,
    clearTargetMappings
};
