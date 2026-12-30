import * as vscode from 'vscode';
import { openDesigner as showDesigner } from '../webview/designerPanel';

export function openDesigner(context: vscode.ExtensionContext): void {
    showDesigner(context);
}
