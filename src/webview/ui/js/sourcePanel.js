
import { state } from './state.js';
import { removeSourceMappings } from './mapping.js';

let sourceCatalog = [];
let sourceCatalogLoaded = false;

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
    const normalize = value => String(value ?? '').trim().toLowerCase();
    const tableName = normalize(source.sourceTable);

    if (!tableName) return undefined;

    // Database/schema names may differ between the source job config and
    // the synchronized DDL catalog. Table name is the primary lookup key.
    const matches = sourceCatalog.filter(item =>
        normalize(item.tableName) === tableName
    );

    if (matches.length <= 1) return matches[0];

    // If the catalog contains the same table name more than once, use the
    // old metadata fields only as a disambiguation hint, never as a requirement.
    const exactMetadataMatch = matches.filter(item =>
        normalize(item.sourceName) === normalize(source.sourceName) &&
        normalize(item.schemaName) === normalize(source.sourceSchema)
    );

    return exactMetadataMatch.length === 1
        ? exactMetadataMatch[0]
        : undefined;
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
function buildCatalogColumns(table, selectedNames = []) {
    const columns = (table.columns || []).map(column => ({
        ...column,
        catalogMissing: false,
        selected: selectedNames.includes(column.name)
    }));
    const known = new Set(columns.map(column => column.name));

    selectedNames.forEach(name => {
        if (known.has(name)) return;
        columns.push({
            name,
            dataType: '',
            ordinalPosition: columns.length + 1,
            nullable: undefined,
            characterMaximumLength: null,
            numericPrecision: null,
            numericScale: null,
            catalogMissing: true,
            selected: true
        });
    });

    return columns;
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

                    ${column.catalogMissing
                        ? '<small class="source-column-warning">Not found in DDL Catalog</small>'
                        : column.dataType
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

                    <label>Source Type</label>
                    <input class="source-type" value="${escapeHtml(source.sourceType || '')}" placeholder="e.g. s3, jdbc">

                    <label>Source Name</label>
                    <input class="source-name" value="${escapeHtml(source.sourceName || '')}" placeholder="Source name">

                    <label>Schema Name</label>
                    <input class="source-schema" value="${escapeHtml(source.sourceSchema || '')}" placeholder="Schema / database">

                    <label>Table Name</label>
                    <input class="source-table-name" value="${escapeHtml(source.sourceTable || '')}" placeholder="Table name">

                    <label>Alias</label>
                    <input class="source-alias" value="${escapeHtml(source.alias || '')}" placeholder="Alias">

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
                        mapping.sourceResolutionPending = false;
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
                source.catalogLoaded = true;
                source.catalogTableFound = true;
                source.requiredColumn = [...new Set([...required, ...referenced])];

                source.columns = buildCatalogColumns(
                    table,
                    source.requiredColumn
                );

                state.selection.sourceId = source.id;
                state.selection.sourceColumn = null;

                notify();
                renderSources();
            });

        const manualFields = {
            '.source-type': 'sourceType',
            '.source-name': 'sourceName',
            '.source-schema': 'sourceSchema',
            '.source-table-name': 'sourceTable'
        };
        Object.entries(manualFields).forEach(([selector, key]) => {
            element.querySelector(selector)?.addEventListener('change', event => {
                source[key] = event.target.value.trim();
                if (key === 'sourceTable' || key === 'sourceName' || key === 'sourceSchema') {
                    source.catalogTableFound = Boolean(getCatalogTable(source));
                }
                notify();
                renderSources();
            });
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
        catalogLoaded: sourceCatalogLoaded,
        catalogTableFound: false,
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

export function refreshSourceCatalog() {
    if (!sourceCatalogLoaded) return;

    // Apply catalog metadata even when the project config was loaded later.
    state.sources.forEach(source => {
        const table = getCatalogTable(source);
        source.catalogLoaded = true;
        source.catalogTableFound = Boolean(table);
        if (!table) {
            source.columns = (source.columns || []).map(column => ({
                ...column,
                catalogMissing: true
            }));
            return;
        }

        const required = new Set(source.requiredColumn || []);
        const mapped = getReferencedSourceColumns(source.id, source);
        const selected = new Set([...required, ...mapped]);

        source.requiredColumn = [...selected];
        source.columns = buildCatalogColumns(
            table,
            [...selected]
        );
    });

    // Resolve only mappings that were ambiguous or unknown during initial
    // normalization; never reattach a mapping explicitly detached by deletion.
    state.targetMappings.forEach(mapping => {
        if (!mapping.sourceResolutionPending || !mapping.source_column) return;

        const matches = state.sources.filter(source =>
            source.catalogTableFound &&
            source.columns.some(column =>
                column.name === mapping.source_column && !column.catalogMissing
            )
        );

        if (matches.length === 1) {
            mapping.sourceId = matches[0].id;
            mapping.sourceResolutionPending = false;
        }
    });

    renderSources();
}

export function setSourceCatalog(tables = []) {
    sourceCatalog = Array.isArray(tables) ? tables : [];
    sourceCatalogLoaded = true;
    refreshSourceCatalog();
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
