
export function validateJobConfig(config) {
    const errors = [];

    const addError = message => errors.push(message);

    const isText = value =>
        typeof value === 'string' && value.trim().length > 0;

    const hasOwn = (object, key) =>
        Object.prototype.hasOwnProperty.call(object, key);

    function validateMapping(mapping, label, options = {}) {
        if (!mapping || typeof mapping !== 'object') {
            addError(`${label}: Mapping không hợp lệ.`);
            return;
        }

        // Pivot là mapping đặc biệt, không yêu cầu target_column.
        if (mapping.type === 'pivot') {
            for (const field of [
                'group_columns',
                'pivot_column',
                'value_column',
                'pivot_columns',
                'agg_func'
            ]) {
                if (!isText(mapping[field])) {
                    addError(`${label}: Thiếu ${field}.`);
                }
            }

            return;
        }

        const hasSource = isText(mapping.source_column);
        const hasExpression = isText(mapping.expr);
        const hasLiteral = hasOwn(mapping, 'literal');

        if (!hasSource && !hasExpression && !hasLiteral) {
            addError(
                `${label}: Cần source_column, expr hoặc literal.`
            );
        }

        if (
            options.requireTarget !== false &&
            !isText(mapping.target_column)
        ) {
            addError(`${label}: Thiếu target_column.`);
        }
    }

    // Job
    if (!isText(config?.job_name)) {
        addError('Job Name không được để trống.');
    }

    if (!isText(config?.product_code)) {
        addError('Product Code không được để trống.');
    }

    if (!config || typeof config !== 'object') {
        return { valid: false, errors: ['Cấu hình JSON không hợp lệ.'] };
    }

    // Sources
    const sources = config.source_infor;

    if (!Array.isArray(sources) || sources.length === 0) {
        addError('Cần ít nhất một Source.');
    } else {
        const ordinals = new Set();

        sources.forEach((source, index) => {
            const label = `Source ${index + 1}`;

            if (!isText(source.tableName)) {
                addError(`${label}: Chưa chọn bảng.`);
            }

            const ordinal = Number(source.ordinalPosition);

            if (!Number.isInteger(ordinal) || ordinal < 1) {
                addError(`${label}: ordinalPosition không hợp lệ.`);
            } else if (ordinals.has(ordinal)) {
                addError(`${label}: ordinalPosition bị trùng.`);
            } else {
                ordinals.add(ordinal);
            }

            const mappings = source.mappings;

            if (mappings !== undefined && !Array.isArray(mappings)) {
                addError(`${label}: mappings phải là một mảng.`);
                return;
            }

            (mappings || []).forEach((mapping, mappingIndex) => {
                validateMapping(
                    mapping,
                    `${label} - Mapping ${mappingIndex + 1}`
                );
            });
        });
    }

    // Target
    const target = config.target_infor;

    if (!target || typeof target !== 'object') {
        addError('Target configuration không hợp lệ.');
        return { valid: false, errors };
    }

    if (!isText(target.target_table)) {
        addError('Target Table không được để trống.');
    }

    if (!isText(target.target_type)) {
        addError('Target Type không được để trống.');
    }

    const requiredColumns = typeof target.required_column === 'string'
        ? target.required_column.split(',').map(x => x.trim()).filter(Boolean)
        : [];

    const uniqueColumns = new Set(
        requiredColumns.map(column => column.toLowerCase())
    );

    if (uniqueColumns.size !== requiredColumns.length) {
        addError('Target có tên cột bị trùng.');
    }

    const targetMappings = target.mappings;

    if (targetMappings !== undefined && !Array.isArray(targetMappings)) {
        addError('Target mappings phải là một mảng.');
    } else {
        (targetMappings || []).forEach((mapping, index) => {
            validateMapping(
                mapping,
                `Target Mapping ${index + 1}`
            );
        });
    }

    return {
        valid: errors.length === 0,
        errors
    };
}
