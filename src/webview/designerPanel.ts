import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { randomBytes } from 'crypto';

import { handleWebviewMessage } from './messageHandler';

let currentPanel: vscode.WebviewPanel | undefined;

export function openDesigner(context: vscode.ExtensionContext): void {
    if (currentPanel) {
        currentPanel.reveal(vscode.ViewColumn.One);
        return;
    }

    const uiRoot = vscode.Uri.joinPath(
        context.extensionUri,
        'src',
        'webview',
        'ui'
    );

    const panel = vscode.window.createWebviewPanel(
        'awsGlueConfigDesigner',
        'AWS Glue Config Studio',
        vscode.ViewColumn.One,
        {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: [uiRoot]
        }
    );

    currentPanel = panel;
    panel.webview.html = getWebviewHtml(panel.webview, uiRoot);

    panel.webview.onDidReceiveMessage(
        async message => {
            await handleWebviewMessage(panel.webview, message);
        },
        undefined,
        context.subscriptions
    );

    panel.onDidDispose(() => {
        currentPanel = undefined;
    }, undefined, context.subscriptions);
}

function getWebviewHtml(
    webview: vscode.Webview,
    uiRoot: vscode.Uri
): string {
    const htmlPath = vscode.Uri.joinPath(uiRoot, 'index.html');
    const cssUri = webview.asWebviewUri(
        vscode.Uri.joinPath(uiRoot, 'css', 'style.css')
    );
    const appUri = webview.asWebviewUri(
        vscode.Uri.joinPath(uiRoot, 'js', 'app.js')
    );
    const nonce = randomBytes(16).toString('hex');

    const csp = [
        "default-src 'none'",
        `style-src ${webview.cspSource}`,
        `script-src ${webview.cspSource} 'nonce-${nonce}'`,
        `img-src ${webview.cspSource} https: data:`,
        `font-src ${webview.cspSource} data:`
    ].join('; ');

    const template = fs.readFileSync(htmlPath.fsPath, 'utf8');

    return template
        .replaceAll('{{CSP}}', csp)
        .replaceAll('{{NONCE}}', nonce)
        .replaceAll('{{CSS_URI}}', cssUri.toString())
        .replaceAll('{{APP_URI}}', appUri.toString());
}
