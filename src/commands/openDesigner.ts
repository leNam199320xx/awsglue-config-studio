
import * as vscode from 'vscode';
import { DesignerPanel } from '../webview/designerPanel';

export function openDesigner(context: vscode.ExtensionContext): void {
    DesignerPanel.createOrShow(context);
}
