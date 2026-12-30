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

    context.subscriptions.push(treeView, openCommand, openConfigCommand, refreshCommand);
}

export function deactivate(): void { }
