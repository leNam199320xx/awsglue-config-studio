import * as path from 'path';
import { readConfigFile } from './configLoader';

export interface ProjectBundle {
    configName: string;
    config: unknown;
    parameter: null;
}

export async function getProjectBundle(
    configPath: string
): Promise<ProjectBundle> {
    const configName = path.basename(configPath);
    const config = await readConfigFile(configPath);

    return {
        configName,
        config,
        parameter: null
    };
}
