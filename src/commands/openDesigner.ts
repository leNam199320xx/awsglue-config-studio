import * as vscode from 'vscode';
import { openDesigner as showDesigner } from '../webview/designerPanel';

export function openDesigner(context: vscode.ExtensionContext, configPath?: string): void {
    showDesigner(context, configPath);
}
