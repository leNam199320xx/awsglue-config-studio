
export interface ColumnMapping {
    id: string;
    sourceId: string;
    sourceColumn: string;
    targetColumnId: string;
    targetColumn: string;
    expr?: string;
    targetDataType?: string;
    castFormat?: string;
}
