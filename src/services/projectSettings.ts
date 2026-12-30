import * as vscode from 'vscode';
import * as path from 'path';

export function getProjectPaths() {
    const config = vscode.workspace.getConfiguration('awsGlueConfigStudio');

    const projectPath = config.get<string>('projectPath', '').trim();
    const distPath = config.get<string>('distPath', '').trim();
    const configuredDdlPath = config.get<string>('ddlCatalogPath', '').trim();

    const configFolder = config.get<string>(
        'configFolder', 'build/job-config'
    );

    const parameterFolder = config.get<string>(
        'parameterFolder', 'build/job-etl-parameter'
    );

    return {
        projectPath,
        distPath,
        ddlCatalogPath: configuredDdlPath
            ? path.isAbsolute(configuredDdlPath)
                ? configuredDdlPath
                : path.join(projectPath, configuredDdlPath)
            : '',
        configPath: projectPath ? path.join(projectPath, configFolder) : '',
        parameterPath: projectPath ? path.join(projectPath, parameterFolder) : ''
    };
}