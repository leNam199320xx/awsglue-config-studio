export interface DistFileInfo {
    name: string;
    group: string;
    filePath: string;
    relativePath: string;
}

/**
 * Target/dist catalog is intentionally deferred.
 * The current editor only loads and saves Job Config and Source metadata.
 */
export async function getDistFiles(): Promise<DistFileInfo[]> {
    return [];
}
