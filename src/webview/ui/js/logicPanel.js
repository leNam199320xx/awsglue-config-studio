
import { state } from './state.js';

import {
    getMapping,
    createMapping,
    updateMapping,
    removeMapping
} from './mapping.js';

import {
    getTargetMapping,
    addTargetMapping,
    updateTargetMapping,
    removeTargetMapping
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

function notify(name = 'mappingsChanged') {
    window.dispatchEvent(new Event(name));
}

function getSource() {
    return state.sources.find(
        source => source.id === state.selection.sourceId
    );
}

function getSelectedColumn() {
    const source = getSource();

    return source?.columns.find(
        column => column.name === state.selection.sourceColumn
    );
}

function getTargetColumn() {
    return state.target.columns.find(
        column => column.id === state.selection.targetColumnId
    );
}

function getSourceMapping(source, columnName) {
    return getMapping(source.id, columnName);
}

function renderEmpty(message) {
    return `<div class="logic-empty">${escapeHtml(message)}</div>`;
}

function renderField(label, id, value, multiline = false) {
    return `
        <label>
            ${escapeHtml(label)}
            ${multiline
                ? `<textarea id="${id}">${escapeHtml(value)}</textarea>`
                : `<input id="${id}" value="${escapeHtml(value)}">`
            }
        </label>
    `;
}

function renderSourceTable(source) {
    return `
        <div class="logic-section">
            <h3>Source Table</h3>

            ${renderField('Table', 'logicSourceTable', source.sourceTable)}

            ${renderField('Alias', 'logicAlias', source.alias)}

            <label>
                Join Type
                <select id="logicJoinType">
                    <option value="">None</option>
                    ${['INNER', 'LEFT', 'RIGHT', 'FULL', 'CROSS']
                        .map(type => `
                            <option value="${type}"
                                ${source.joinType === type ? 'selected' : ''}>
                                ${type}
                            </option>
                        `).join('')}
                </select>
            </label>

            ${renderField(
                'Join Condition',
                'logicJoinCondition',
                source.joinCondition,
                true
            )}

            ${renderField(
                'Filter Predicate',
                'logicFilterPredicate',
                source.filterPredicate,
                true
            )}

            ${renderField(
                'Push Down Predicate',
                'logicPushDownPredicate',
                source.pushDownPredicate,
                true
            )}
        </div>
    `;
}

function renderSourceColumn(source, column) {
    const mapping = getSourceMapping(source, column.name);

    const targetOptions = state.target.columns.map(target => `
        <option value="${escapeHtml(target.id)}"
            ${mapping?.targetColumnId === target.id ? 'selected' : ''}>
            ${escapeHtml(target.name)}
        </option>
    `).join('');

    const type = mapping?.literal !== undefined
        ? 'literal'
        : mapping?.expr
            ? 'expr'
            : 'source';

    return `
        <div class="logic-section">
            <h3>Source Column: ${escapeHtml(column.name)}</h3>

            <label>
                Mapping Type
                <select id="logicMappingType">
                    <option value="source" ${type === 'source' ? 'selected' : ''}>
                        Source Column
                    </option>
                    <option value="expr" ${type === 'expr' ? 'selected' : ''}>
                        Expression
                    </option>
                    <option value="literal" ${type === 'literal' ? 'selected' : ''}>
                        Literal
                    </option>
                </select>
            </label>

            <label>
                Target Column
                <select id="logicTargetColumn">
                    <option value="">-- Select target --</option>
                    ${targetOptions}
                </select>
            </label>

            <div id="logicExpressionFields">
                ${type === 'expr'
                    ? renderField('Expression', 'logicExpression', mapping?.expr || '', true)
                    : ''}
                ${type === 'literal'
                    ? renderField('Literal Value', 'logicLiteral', mapping?.literal ?? '', true)
                    : ''}
            </div>

            ${renderField(
                'Target Data Type',
                'logicTargetDataType',
                mapping?.targetDataType || ''
            )}

            ${renderField(
                'Cast Format',
                'logicCastFormat',
                mapping?.castFormat || ''
            )}

            <button id="btnSaveSourceMapping" type="button">
                Save Mapping
            </button>

            <button id="btnDeleteSourceMapping" type="button">
                Delete Mapping
            </button>
        </div>
    `;
}

function renderTargetColumn(column) {
    const mapping = getTargetMapping(column.name);

    const sourceOptions = state.sources.flatMap(source =>
        source.columns.map(sourceColumn => {
            const value = `${source.id}|${encodeURIComponent(sourceColumn.name)}`;

            return `
                <option value="${escapeHtml(value)}"
                    ${mapping?.sourceId === source.id &&
                    mapping?.source_column === sourceColumn.name
                        ? 'selected'
                        : ''}>
                    ${escapeHtml(source.alias || source.sourceTable)}
                    .${escapeHtml(sourceColumn.name)}
                </option>
            `;
        })
    ).join('');

    const type = mapping?.literal !== undefined
        ? 'literal'
        : mapping?.expr
            ? 'expr'
            : 'source';

    return `
        <div class="logic-section">
            <h3>Target Column: ${escapeHtml(column.name)}</h3>

            <label>
                Mapping Type
                <select id="logicTargetMappingType">
                    <option value="source" ${type === 'source' ? 'selected' : ''}>
                        Source Column
                    </option>
                    <option value="expr" ${type === 'expr' ? 'selected' : ''}>
                        Expression
                    </option>
                    <option value="literal" ${type === 'literal' ? 'selected' : ''}>
                        Literal
                    </option>
                </select>
            </label>

            <label>
                Source Column
                <select id="logicSourceColumn">
                    <option value="">-- Select source --</option>
                    ${sourceOptions}
                </select>
            </label>

            <div id="logicTargetExpressionFields">
                ${type === 'expr'
                    ? renderField('Expression', 'logicTargetExpression', mapping?.expr || '', true)
                    : ''}
                ${type === 'literal'
                    ? renderField('Literal Value', 'logicTargetLiteral', mapping?.literal ?? '', true)
                    : ''}
            </div>

            ${renderField(
                'Target Data Type',
                'logicTargetMappingDataType',
                mapping?.target_data_type || column.dataType || ''
            )}

            ${renderField(
                'Cast Format',
                'logicTargetMappingCastFormat',
                mapping?.castFormat || ''
            )}

            <button id="btnSaveTargetMapping" type="button">
                Save Mapping
            </button>

            <button id="btnDeleteTargetMapping" type="button">
                Delete Mapping
            </button>
        </div>
    `;
}

function bindSourceTable(source) {
    const fields = {
        logicAlias: 'alias',
        logicJoinCondition: 'joinCondition',
        logicFilterPredicate: 'filterPredicate',
        logicPushDownPredicate: 'pushDownPredicate'
    };

    Object.entries(fields).forEach(([id, key]) => {
        const element = document.getElementById(id);

        element?.addEventListener('change', () => {
            source[key] = element.value;
            notify('sourcesChanged');
        });
    });

    $('#logicJoinType')?.addEventListener('change', event => {
        source.joinType = event.target.value;
        notify('sourcesChanged');
    });
}

function bindSourceColumn(source, column) {
    const getType = () => $('#logicMappingType')?.value || 'source';

    $('#logicMappingType')?.addEventListener('change', () => {
        renderLogic();
    });

    $('#btnSaveSourceMapping')?.addEventListener('click', () => {
        const type = getType();
        const targetColumnId = $('#logicTargetColumn')?.value || '';

        if (!targetColumnId) {
            alert('Please select a Target Column.');
            return;
        }

        const target = state.target.columns.find(
            item => item.id === targetColumnId
        );

        if (!target) return;

        let mapping = getSourceMapping(source, column.name);

        if (!mapping) {
            mapping = createMapping(
                source.id,
                column.name,
                targetColumnId
            );
        }

        updateMapping(mapping.id, {
            targetColumnId,
            targetColumn: target.name,
            expr: type === 'expr'
                ? $('#logicExpression')?.value || ''
                : '',
            literal: type === 'literal'
                ? $('#logicLiteral')?.value ?? ''
                : undefined,
            targetDataType: $('#logicTargetDataType')?.value || '',
            castFormat: $('#logicCastFormat')?.value || ''
        });

        notify();
        renderLogic();
    });

    $('#btnDeleteSourceMapping')?.addEventListener('click', () => {
        const mapping = getSourceMapping(source, column.name);

        if (!mapping) return;

        removeMapping(mapping.id);
        renderLogic();
    });
}

function bindTargetColumn(column) {
    $('#logicTargetMappingType')?.addEventListener('change', () => {
        renderLogic();
    });

    $('#btnSaveTargetMapping')?.addEventListener('click', () => {
        const type = $('#logicTargetMappingType')?.value || 'source';
        const sourceValue = $('#logicSourceColumn')?.value || '';

        let sourceId = '';
        let sourceColumn = '';

        if (type === 'source' && sourceValue) {
            const separator = sourceValue.indexOf('|');

            sourceId = sourceValue.slice(0, separator);
            sourceColumn = decodeURIComponent(
                sourceValue.slice(separator + 1)
            );
        }

        if (type === 'source' && !sourceColumn) {
            alert('Please select a Source Column.');
            return;
        }

        let mapping = getTargetMapping(column.name);

        if (!mapping) {
            mapping = addTargetMapping(column.name);
        }

        updateTargetMapping(mapping.id, {
            sourceId,
            source_column: type === 'source' ? sourceColumn : '',
            expr: type === 'expr'
                ? $('#logicTargetExpression')?.value || ''
                : '',
            literal: type === 'literal'
                ? $('#logicTargetLiteral')?.value ?? ''
                : undefined,
            target_data_type:
                $('#logicTargetMappingDataType')?.value || '',
            castFormat:
                $('#logicTargetMappingCastFormat')?.value || ''
        });

        notify();
        renderLogic();
    });

    $('#btnDeleteTargetMapping')?.addEventListener('click', () => {
        const mapping = getTargetMapping(column.name);

        if (!mapping) return;

        removeTargetMapping(mapping.id);
        renderLogic();
    });
}

export function renderLogic() {
    const container = $('#logicPanel');

    if (!container) return;

    const source = getSource();
    const column = getSelectedColumn();
    const target = getTargetColumn();

    if (!source) {
        container.innerHTML = renderEmpty('Select a Source or Target Column.');
        return;
    }

    if (target) {
        container.innerHTML = renderTargetColumn(target);
        bindTargetColumn(target);
        return;
    }

    if (column) {
        container.innerHTML = renderSourceColumn(source, column);
        bindSourceColumn(source, column);
        return;
    }

    container.innerHTML = renderSourceTable(source);
    bindSourceTable(source);
}
