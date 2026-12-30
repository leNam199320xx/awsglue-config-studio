import * as path from 'path';
import { getConfigFiles, getParameterFiles } from './sourceCatalog';
import { readConfigFile } from './configLoader';

export interface ProjectBundle {
    configName: string;
    config: unknown;
    parameter: unknown | null;
}

export async function getProjectBundle(
    configPath: string
): Promise<ProjectBundle> {
    const configName = path.basename(configPath);
    const parameterFiles = await getParameterFiles();

    const parameterFile = parameterFiles.find(
        file => file.name.toLowerCase() === configName.toLowerCase()
    );

    const config = await readConfigFile(configPath);

    const parameter = parameterFile
        ? await readConfigFile(parameterFile.filePath)
        : null;

    return {
        configName,
        config,
        parameter
    };
}