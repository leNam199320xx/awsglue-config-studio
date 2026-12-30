import { state } from './state.js';
import { renameSourceTargetMapping, removeTargetColumnMappings } from './mapping.js';
import { renameTargetMapping, removeTargetColumnMapping } from './targetMapping.js';

const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function syncRequiredColumns() {
    state.target.requiredColumn = state.target.columns
        .filter(column => column.required)
        .map(column => column.name);
}

function renderColumn(column) {
    return `
        <div class="target-column" data-column-id="${escapeHtml(column.id)}" tabindex="0" role="button">
            <input type="checkbox" class="target-required" title="Required column" ${column.required ? 'checked' : ''}>
            <input type="text" class="target-column-name" value="${escapeHtml(column.name)}" placeholder="Column name">
            <input type="text" class="target-column-type" value="${escapeHtml(column.dataType || '')}" placeholder="Data type">
            <button type="button" class="target-delete" title="Delete column">×</button>
        </div>`;
}

function bindTargetSettings() {
    const fields = {
        targetType: 'targetType',
        targetDatabase: 'targetDatabase',
        targetTable: 'targetTable',
        s3Location: 's3Location',
        removeDuplicate: 'removeDuplicate'
    };
    Object.entries(fields).forEach(([id, key]) => {
        const element = document.getElementById(id);
        if (!element) return;
        element.value = state.target[key] ?? '';
        if (element.dataset.bound) return;
        element.dataset.bound = 'true';
        element.addEventListener('change', () => {
            state.target[key] = element.value;
            window.dispatchEvent(new Event('targetChanged'));
        });
    });
}

function bindColumns(container) {
    container.querySelectorAll('.target-column').forEach(element => {
        const id = element.dataset.columnId;
        const column = state.target.columns.find(item => item.id === id);
        if (!column) return;

        const selectColumn = () => {
            state.selection.targetColumnId = column.id;
            state.selection.sourceId = null;
            state.selection.sourceColumn = null;
            window.dispatchEvent(new Event('selectionChanged'));
        };
        element.addEventListener('click', event => {
            if (event.target.closest('button')) return;
            selectColumn();
        });
        element.addEventListener('keydown', event => {
            if (event.target !== element || !['Enter', ' '].includes(event.key)) return;
            event.preventDefault();
            selectColumn();
        });

        const required = element.querySelector('.target-required');
        const nameInput = element.querySelector('.target-column-name');
        const typeInput = element.querySelector('.target-column-type');
        const deleteButton = element.querySelector('.target-delete');

        required.addEventListener('change', () => {
            column.required = required.checked;
            syncRequiredColumns();
            updateTargetCount();
            window.dispatchEvent(new Event('targetChanged'));
        });

        nameInput.addEventListener('change', () => {
            const newName = nameInput.value.trim();
            const oldName = column.name;
            if (!newName) {
                nameInput.value = oldName;
                return;
            }
            const duplicated = state.target.columns.some(item =>
                item.id !== id && item.name.toLowerCase() === newName.toLowerCase()
            );
            if (duplicated) {
                alert(`Target column "${newName}" already exists.`);
                nameInput.value = oldName;
                return;
            }
            if (newName === oldName) return;
            column.name = newName;
            renameSourceTargetMapping(oldName, newName);
            renameTargetMapping(oldName, newName);
            syncRequiredColumns();
            window.dispatchEvent(new Event('targetChanged'));
            renderTarget();
        });

        typeInput.addEventListener('change', () => {
            column.dataType = typeInput.value.trim();
            state.mappings.forEach(mapping => {
                if (mapping.targetColumnId === id) mapping.targetDataType = column.dataType;
            });
            state.targetMappings.forEach(mapping => {
                if (mapping.target_column === column.name) mapping.target_data_type = column.dataType;
            });
            window.dispatchEvent(new Event('mappingsChanged'));
            window.dispatchEvent(new Event('targetChanged'));
        });

        deleteButton.addEventListener('click', () => {
            if (!confirm(`Delete target column "${column.name}"?`)) return;
            removeTargetColumnMappings(id);
            removeTargetColumnMapping(column.name);
            state.target.columns = state.target.columns.filter(item => item.id !== id);
            syncRequiredColumns();
            if (state.selection.targetColumnId === id) state.selection.targetColumnId = null;
            window.dispatchEvent(new Event('mappingsChanged'));
            window.dispatchEvent(new Event('targetChanged'));
            renderTarget();
        });
    });
}

function addTargetColumn() {
    const name = prompt('Enter target column name:');
    if (!name || !name.trim()) return;
    const normalizedName = name.trim();
    const duplicated = state.target.columns.some(column =>
        column.name.toLowerCase() === normalizedName.toLowerCase()
    );
    if (duplicated) {
        alert(`Target column "${normalizedName}" already exists.`);
        return;
    }
    state.target.columns.push({
        id: crypto.randomUUID(),
        name: normalizedName,
        dataType: '',
        required: true
    });
    syncRequiredColumns();
    window.dispatchEvent(new Event('targetChanged'));
    renderTarget();
}

function updateTargetCount() {
    const element = $('#targetCount');
    if (element) element.textContent = `${state.target.columns.length} Columns`;
}

export function renderTarget() {
    if (!$('#targetPanel')) return;
    const columnsContainer = $('#targetColumns');
    bindTargetSettings();

    const button = $('#btnAddTargetColumn');
    if (button && !button.dataset.bound) {
        button.dataset.bound = 'true';
        button.addEventListener('click', addTargetColumn);
    }

    if (columnsContainer) {
        columnsContainer.innerHTML = state.target.columns.map(renderColumn).join('');
        bindColumns(columnsContainer);
    }
    updateTargetCount();
}

export { addTargetColumn };
