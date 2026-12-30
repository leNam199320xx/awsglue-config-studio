
export interface SourceColumn {
    name: string;
    dataType: string;
    nullable?: boolean;
    selected: boolean;
}

export interface SourceTable {
    id: string;
    sourceType: string;
    sourceName: string;
    sourceSchema: string;
    sourceTable: string;
    alias: string;
    ordinalPosition: number;
    requiredColumn: string[];
    filterPredicate?: string;
    joinCondition?: string;
    joinType?: string;
    columns: SourceColumn[];
}
