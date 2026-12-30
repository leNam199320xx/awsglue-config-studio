
import { state } from './state.js';

import {
    renameSourceTargetMapping,
    removeTargetColumnMappings
} from './mapping.js';

import {
    renameTargetMapping,
    removeTargetColumnMapping
} from './targetMapping.js';

const $ = selector => document.querySelector(selector);

const escapeHtml = value => String(value ?? '').replace(
    /[&<>"']/g,
    char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]
);

function createId() {
    return crypto.randomUUID();
}

function notify() {
    window.dispatchEvent(new Event('targetChanged'));
}

function syncRequiredColumns() {
    state.target.requiredColumn = state.target.columns
        .filter(column => column.required)
        .map(column => column.name);
}

function renderColumn(column) {
    return `
        <div class="target-column" data-column-id="${escapeHtml(column.id)}">

            <input
                type="checkbox"
                class="target-required"
                title="Required column"
                ${column.required ? 'checked' : ''}
            >

            <input
                type="text"
                class="target-column-name"
                value="${escapeHtml(column.name)}"
                placeholder="Column name"
                title="Target column name"
            >

            <input
                type="text"
                class="target-column-type"
                value="${escapeHtml(column.dataType || '')}"
                placeholder="Data type"
                title="Target data type"
            >

            <button
                type="button"
                class="target-delete"
                title="Delete column"
            >×</button>

        </div>
    `;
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

        if (!element || element.dataset.bound) return;

        element.dataset.bound = 'true';

        element.value = state.target[key] || '';

        element.addEventListener('change', () => {
            state.target[key] = element.value;
            notify();
        });
    });
}

function bindColumns(container) {
    container.querySelectorAll('.target-column').forEach(element => {
        const id = element.dataset.columnId;

        const column = state.target.columns.find(
            item => item.id === id
        );

        if (!column) return;

        const required = element.querySelector('.target-required');
        const nameInput = element.querySelector('.target-column-name');
        const typeInput = element.querySelector('.target-column-type');
        const deleteButton = element.querySelector('.target-delete');

        required.addEventListener('change', () => {
            column.required = required.checked;

            syncRequiredColumns();
            updateTargetCount();
            notify();
        });

        nameInput.addEventListener('change', () => {
            const newName = nameInput.value.trim();
            const oldName = column.name;

            if (!newName) {
                nameInput.value = oldName;
                return;
            }

            const duplicated = state.target.columns.some(item =>
                item.id !== id &&
                item.name.toLowerCase() === newName.toLowerCase()
            );

            if (duplicated) {
                alert(`Target column "${newName}" already exists.`);
                nameInput.value = oldName;
                return;
            }

            if (newName === oldName) return;

            column.name = newName;

            // Giữ mapping của Source khi đổi tên Target Column.
            renameSourceTargetMapping(oldName, newName);

            // Giữ mapping độc lập của Target.
            renameTargetMapping(oldName, newName);

            syncRequiredColumns();
            notify();
            renderTarget();
        });

        typeInput.addEventListener('change', () => {
            column.dataType = typeInput.value.trim();

            // Đồng bộ kiểu dữ liệu vào các mapping liên quan.
            state.mappings.forEach(mapping => {
                if (mapping.targetColumnId === id) {
                    mapping.targetDataType = column.dataType;
                }
            });

            state.targetMappings.forEach(mapping => {
                if (mapping.target_column === column.name) {
                    mapping.target_data_type = column.dataType;
                }
            });

            window.dispatchEvent(new Event('mappingsChanged'));
            notify();
        });

        deleteButton.addEventListener('click', () => {
            if (!confirm(`Delete target column "${column.name}"?`)) {
                return;
            }

            // Xóa mapping Source theo ID của Target Column.
            removeTargetColumnMappings(id);

            // Xóa mapping Target theo tên cột.
            removeTargetColumnMapping(column.name);

            state.target.columns = state.target.columns.filter(
                item => item.id !== id
            );

            syncRequiredColumns();

            if (state.selection.targetColumnId === id) {
                state.selection.targetColumnId = null;
            }

            window.dispatchEvent(new Event('mappingsChanged'));
            notify();
            renderTarget();
        });
    });
}

function bindAddColumn() {
    const button = $('#btnAddTargetColumn');

    if (!button || button.dataset.bound) return;

    button.dataset.bound = 'true';

    button.addEventListener('click', addTargetColumn);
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
        id: createId(),
        name: normalizedName,
        dataType: '',
        required: true
    });

    syncRequiredColumns();
    notify();
    renderTarget();
}

function updateTargetCount() {
    const element = $('#targetCount');

    if (element) {
        element.textContent = `${state.target.columns.length} Columns`;
    }
}

export function renderTarget() {
    const container = $('#targetPanel');

    if (!container) return;

    const columnsContainer = $('#targetColumns');

    bindTargetSettings();
    bindAddColumn();

    if (columnsContainer) {
        columnsContainer.innerHTML = state.target.columns
            .map(renderColumn)
            .join('');

        bindColumns(columnsContainer);
    }

    updateTargetCount();
}

export { addTargetColumn };
