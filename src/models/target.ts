
export interface TargetColumn {
    id: string;
    name: string;
    dataType: string;
    nullable?: boolean;
    required: boolean;
}

export interface TargetConfig {
    targetType: string;
    targetDatabase: string;
    targetTable: string;
    s3Location: string;
    removeDuplicate: string;
    requiredColumn: string[];
    columns: TargetColumn[];
}
