
import * as vscode from 'vscode';
import { openDesigner } from './commands/openDesigner';

export function activate(context: vscode.ExtensionContext): void {
    const command = vscode.commands.registerCommand(
        'awsGlueConfigStudio.openDesigner',
        () => openDesigner(context)
    );

    context.subscriptions.push(command);
}

export function deactivate(): void { }
