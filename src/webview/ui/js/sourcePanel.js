
import { state } from './state.js';
import { removeSourceMappings } from './mapping.js';

let sourceCatalog = [];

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

function notify(eventName = 'sourcesChanged') {
    window.dispatchEvent(new Event(eventName));
}

function createId() {
    return crypto.randomUUID();
}

function getCatalogTable(source) {
    return sourceCatalog.find(item =>
        item.sourceName === source.sourceName &&
        item.schemaName === source.sourceSchema &&
        item.tableName === source.sourceTable
    );
}

function getReferencedSourceColumns(sourceId, source) {
    const names = [
        ...state.mappings
            .filter(mapping => mapping.sourceId === sourceId)
            .map(mapping => mapping.sourceColumn),
        ...state.targetMappings
            .filter(mapping => mapping.sourceId === sourceId)
            .map(mapping => mapping.source_column),
        ...(source?.sourceMappings || []).map(mapping =>
            mapping.sourceColumn || mapping.source_column
        )
    ];

    return new Set(names.filter(name =>
        typeof name === 'string' && name.trim()
    ));
}

function renderCatalogOptions(source) {
    const selected = getCatalogTable(source);

    return `
        <option value="">-- Select table --</option>
        ${sourceCatalog.map((table, index) => {
            const value = String(index);

            return `
                <option value="${value}"
                    ${selected === table ? 'selected' : ''}>
                    ${escapeHtml(table.sourceName)} /
                    ${escapeHtml(table.schemaName)} /
                    ${escapeHtml(table.tableName)}
                </option>
            `;
        }).join('')}
    `;
}

function renderSourceColumns(source) {
    if (!source.columns?.length) {
        return `
            <div class="source-empty">
                No columns available.
            </div>
        `;
    }

    return `
        <div class="source-columns">
            ${source.columns.map(column => `
                <label class="source-column">
                    <input
                        type="checkbox"
                        class="source-column-checkbox"
                        data-column="${escapeHtml(column.name)}"
                        ${source.requiredColumn.includes(column.name)
                            ? 'checked'
                            : ''}
                    >

                    <span>${escapeHtml(column.name)}</span>

                    ${column.dataType
                        ? `<small>${escapeHtml(column.dataType)}</small>`
                        : ''}
                </label>
            `).join('')}
        </div>
    `;
}

function renderSource(source, index) {
    const selected = state.selection.sourceId === source.id &&
        !state.selection.sourceColumn;

    const expanded = source.expanded !== false;

    return `
        <article class="source-item ${selected ? 'selected' : ''}"
            data-source-id="${escapeHtml(source.id)}">

            <div class="source-item-header">

                <button
                    type="button"
                    class="source-expand"
                    data-action="expand"
                    title="Expand or collapse"
                >
                    ${expanded ? '▼' : '▶'}
                </button>

                <div class="source-item-title"
                    data-action="select-source">
                    <strong>
                        ${escapeHtml(source.alias || `Source ${index + 1}`)}
                    </strong>

                    <small>
                        ${escapeHtml(source.sourceTable || 'No table selected')}
                    </small>
                </div>

                <button
                    type="button"
                    class="source-delete"
                    data-action="delete"
                    title="Delete source"
                >
                    ×
                </button>
            </div>

            ${expanded ? `
                <div class="source-item-content">

                    <label>Source Table</label>

                    <select class="source-table-select">
                        ${renderCatalogOptions(source)}
                    </select>

                    <label>Alias</label>

                    <input
                        class="source-alias"
                        value="${escapeHtml(source.alias || '')}"
                        placeholder="Alias"
                    >

                    <div class="source-column-header">
                        <strong>Columns</strong>
                        <small>${source.requiredColumn.length} selected</small>
                    </div>

                    ${renderSourceColumns(source)}

                </div>
            ` : ''}
        </article>
    `;
}

function bindSourceEvents(container) {
    container.querySelectorAll('.source-item').forEach(element => {
        const sourceId = element.dataset.sourceId;

        const source = state.sources.find(
            item => item.id === sourceId
        );

        if (!source) return;

        element.querySelector('[data-action="expand"]')
            ?.addEventListener('click', () => {
                source.expanded = source.expanded === false;
                renderSources();
            });

        element.querySelector('[data-action="select-source"]')
            ?.addEventListener('click', () => {
                state.selection.sourceId = source.id;
                state.selection.sourceColumn = null;
                state.selection.targetColumnId = null;

                notify('selectionChanged');
                renderSources();
            });

        element.querySelector('[data-action="delete"]')
            ?.addEventListener('click', () => {
                if (!confirm(`Delete ${source.alias || source.sourceTable}?`)) {
                    return;
                }

                removeSourceMappings(source.id);

                state.sources = state.sources.filter(
                    item => item.id !== source.id
                );

                // Keep Target Mappings when their Source is deleted.
                // Clearing ownership makes the mapping unresolved, so validation
                // blocks Preview/Export until the user reassigns or removes it.
                state.targetMappings.forEach(mapping => {
                    if (mapping.sourceId === source.id) {
                        mapping.sourceId = '';
                    }
                });

                if (state.selection.sourceId === source.id) {
                    state.selection = {
                        sourceId: null,
                        sourceColumn: null,
                        targetColumnId: null
                    };
                }

                notify();
                renderSources();
            });

        element.querySelector('.source-table-select')
            ?.addEventListener('change', event => {
                const index = event.target.value;

                if (index === '') return;

                const table = sourceCatalog[Number(index)];
                if (!table) return;

                // Keep existing requirements and mappings when changing tables.
                // References missing from the new DDL remain visible as unresolved columns.
                const required = new Set(source.requiredColumn || []);
                const referenced = getReferencedSourceColumns(source.id, source);

                // source_type belongs to the job config, not the DDL catalog.
                source.sourceName = table.sourceName;
                source.sourceSchema = table.schemaName;
                source.sourceTable = table.tableName;
                source.requiredColumn = [...new Set([...required, ...referenced])];

                source.columns = (table.columns || []).map(column => ({
                    name: typeof column === 'string'
                        ? column
                        : column.name,
                    dataType: typeof column === 'string'
                        ? ''
                        : column.dataType || '',
                    ordinalPosition: typeof column === 'string'
                        ? 0
                        : column.ordinalPosition || 0,
                    nullable: typeof column === 'string'
                        ? undefined
                        : column.nullable,
                    characterMaximumLength: typeof column === 'string'
                        ? null
                        : column.characterMaximumLength ?? null,
                    numericPrecision: typeof column === 'string'
                        ? null
                        : column.numericPrecision ?? null,
                    numericScale: typeof column === 'string'
                        ? null
                        : column.numericScale ?? null,
                    selected: source.requiredColumn.includes(
                        typeof column === 'string' ? column : column.name
                    )
                }));

                const knownColumns = new Set(
                    source.columns.map(column => column.name)
                );

                source.requiredColumn.forEach(name => {
                    if (knownColumns.has(name)) return;
                    source.columns.push({
                        name,
                        dataType: '',
                        ordinalPosition: source.columns.length + 1,
                        nullable: undefined,
                        characterMaximumLength: null,
                        numericPrecision: null,
                        numericScale: null,
                        selected: true
                    });
                });

                state.selection.sourceId = source.id;
                state.selection.sourceColumn = null;

                notify();
                renderSources();
            });

        element.querySelector('.source-alias')
            ?.addEventListener('change', event => {
                source.alias = event.target.value.trim();
                notify();
                renderSources();
            });

        element.querySelectorAll('.source-column-checkbox')
            .forEach(checkbox => {
                checkbox.addEventListener('change', () => {
                    const columnName = checkbox.dataset.column;

                    if (checkbox.checked) {
                        if (!source.requiredColumn.includes(columnName)) {
                            source.requiredColumn.push(columnName);
                        }
                    } else {
                        const referenced = getReferencedSourceColumns(
                            source.id,
                            source
                        );

                        // A mapped column is implicitly required by the mapping.
                        // Keep it selected until the mapping itself is removed.
                        if (referenced.has(columnName)) {
                            checkbox.checked = true;
                            alert(
                                `Column "${columnName}" is used by a mapping. ` +
                                'Remove or change that mapping before unselecting the column.'
                            );
                            return;
                        }

                        source.requiredColumn =
                            source.requiredColumn.filter(
                                name => name !== columnName
                            );
                    }

                    source.columns.forEach(column => {
                        if (column.name === columnName) {
                            column.selected = checkbox.checked;
                        }
                    });

                    notify();
                    renderSources();
                });
            });

        element.querySelectorAll('.source-column').forEach(label => {
            label.addEventListener('click', event => {
                if (event.target.matches('input')) return;

                const columnName = label.querySelector(
                    '.source-column-checkbox'
                )?.dataset.column;

                if (!columnName) return;

                state.selection.sourceId = source.id;
                state.selection.sourceColumn = columnName;
                state.selection.targetColumnId = null;

                notify('selectionChanged');
                renderSources();
            });
        });
    });
}

function removeSourceMapping(id) {
    removeSourceMappingsById(id);
}

function removeSourceMappingsById(id) {
    state.mappings = state.mappings.filter(
        item => item.id !== id
    );

    window.dispatchEvent(new Event('mappingsChanged'));
}

function bindSearch() {
    const search = $('#sourceSearch');

    if (!search || search.dataset.bound) return;

    search.dataset.bound = 'true';

    search.addEventListener('input', () => {
        const keyword = search.value.trim().toLowerCase();

        document.querySelectorAll('.source-item').forEach(element => {
            const source = state.sources.find(
                item => item.id === element.dataset.sourceId
            );

            if (!source) return;

            const text = [
                source.alias,
                source.sourceType,
                source.sourceName,
                source.sourceSchema,
                source.sourceTable
            ].join(' ').toLowerCase();

            element.hidden = !text.includes(keyword);
        });
    });
}

function bindAddSource() {
    const button = $('#btnAddSource');

    if (!button || button.dataset.bound) return;

    button.dataset.bound = 'true';

    button.addEventListener('click', addSource);
}

function addSource() {
    const source = {
        id: createId(),
        ordinalPosition: state.sources.length + 1,

        sourceType: '',
        sourceName: '',
        sourceSchema: '',
        sourceTable: '',
        alias: '',

        requiredColumn: [],
        columns: [],

        filterPredicate: '',
        pushDownPredicate: '',

        joinCondition: '',
        joinType: '',

        sourceMappings: [],
        raw: {},
        expanded: true
    };

    state.sources.push(source);

    state.selection.sourceId = source.id;
    state.selection.sourceColumn = null;
    state.selection.targetColumnId = null;

    notify();
    renderSources();
}

function updateSourceCount() {
    const element = $('#sourceCount');

    if (element) {
        element.textContent = `${state.sources.length} Sources`;
    }
}

export function setSourceCatalog(tables = []) {
    sourceCatalog = Array.isArray(tables) ? tables : [];

    // Hydrate loaded Sources from the complete DDL catalog.
    state.sources.forEach(source => {
        const table = getCatalogTable(source);
        if (!table) return;

        const required = new Set(source.requiredColumn || []);
        const mapped = getReferencedSourceColumns(source.id, source);
        const selected = new Set([...required, ...mapped]);

        // Any mapped column must also be extracted from the source.
        source.requiredColumn = [...selected];

        const columns = (table.columns || []).map(column => ({
            ...column,
            selected: selected.has(column.name)
        }));
        const known = new Set(columns.map(column => column.name));

        selected.forEach(name => {
            if (!known.has(name)) {
                columns.push({
                    name,
                    dataType: '',
                    ordinalPosition: columns.length + 1,
                    nullable: undefined,
                    characterMaximumLength: null,
                    numericPrecision: null,
                    numericScale: null,
                    selected: selected.has(name)
                });
            }
        });

        source.columns = columns;
    });

    renderSources();
}

export function renderSources() {
    const container = $('#sourceList');
    if (!container) return;

    container.innerHTML = state.sources
        .map(renderSource)
        .join('');

    bindSourceEvents(container);
    bindAddSource();
    bindSearch();
    updateSourceCount();
}

export { addSource };
