import * as vscode from 'vscode';
import { openDesigner } from './commands/openDesigner';
import { ConfigFilesTreeProvider } from './commands/configFilesTree';

export function activate(context: vscode.ExtensionContext): void {
    const configFilesProvider = new ConfigFilesTreeProvider();
    const treeView = vscode.window.createTreeView('awsGlueConfigStudio.configFiles', {
        treeDataProvider: configFilesProvider,
        showCollapseAll: false
    });

    const openCommand = vscode.commands.registerCommand(
        'awsGlueConfigStudio.openDesigner',
        () => openDesigner(context)
    );

    const openConfigCommand = vscode.commands.registerCommand(
        'awsGlueConfigStudio.openConfig',
        (filePath: string) => openDesigner(context, filePath)
    );

    const refreshCommand = vscode.commands.registerCommand(
        'awsGlueConfigStudio.refreshConfigFiles',
        () => configFilesProvider.refresh()
    );

    const settingsCommand = vscode.commands.registerCommand(
        'awsGlueConfigStudio.openSettings',
        () => vscode.commands.executeCommand(
            'workbench.action.openSettings',
            '@ext:local.aws-glue-config-studio'
        )
    );

    context.subscriptions.push(
        treeView,
        openCommand,
        openConfigCommand,
        refreshCommand,
        settingsCommand
    );
}

export function deactivate(): void { }
