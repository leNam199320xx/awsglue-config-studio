
export interface JobConfig {
    id: string;
    active: boolean;
    business_type: string;
    description: string;
    execution_order: number;
    expected_records: number;
    job_name: string;
    last_runtime?: string;
    last_success_time?: string;
    product_code: string;
    source_infor: SourceTable[];
    target_infor: TargetConfig;
    update_time?: string;
}

export interface SourceTable {
    ordinalPosition: number;
    fillter_predicate?: string;
    push_down_predicate?: string;
    required_column: string;
    schemaName: string;
    source_name: string;
    source_type: string;
    tableName: string;
    alias?: string;
    joinCondition?: string;
    joinType?: string;
    mappings?: ColumnMapping[];
}

export interface TargetConfig {
    mappings: ColumnMapping[];
    remove_duplicate: string;
    required_column: string;
    s3_location?: string;
    target_database: string;
    target_table: string;
    target_type: string;
}

export interface ColumnMapping {
    type?: string;

    source_column?: string;
    target_column: string;
    expr?: string;
    literal?: string;

    target_data_type?: string;
    castFormat?: string;

    // Pivot mapping
    group_columns?: string;
    pivot_column?: string;
    value_column?: string;
    pivot_columns?: string;
    agg_func?: string;
}
