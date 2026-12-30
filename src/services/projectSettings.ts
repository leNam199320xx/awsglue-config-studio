import * as vscode from 'vscode';

export interface ProjectPaths {
    configPath: string;
    parameterPath: string;
    ddlCatalogPath: string;
    sourceTableConfigPath: string;
}

export function getProjectPaths(): ProjectPaths {
    const config = vscode.workspace.getConfiguration('awsGlueConfigStudio');

    return {
        configPath: config.get<string>(
            'configFolder',
            'G:\\vpbank\\GlueETL\\awsglue-reconciles\\build\\job-config'
        ).trim(),
        parameterPath: config.get<string>(
            'parameterFolder',
            'G:\\vpbank\\GlueETL\\awsglue-reconciles\\build\\job-etl-parameter'
        ).trim(),
        ddlCatalogPath: config.get<string>(
            'ddlCatalogPath',
            'G:\\vpbank\\GlueETL\\ddl_eod_full.csv'
        ).trim(),
        sourceTableConfigPath: config.get<string>(
            'sourceTableConfigFolder',
            'G:\\vpbank\\GlueETL\\awsglue-data-processing\\build\\job-config-source-table'
        ).trim()
    };
}
