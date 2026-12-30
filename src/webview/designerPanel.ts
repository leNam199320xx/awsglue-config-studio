import * as vscode from 'vscode';
import * as fs from 'fs';
import { randomBytes } from 'crypto';

import { handleWebviewMessage } from './messageHandler';
import { getProjectBundle } from '../services/projectCatalog';

let currentPanel: vscode.WebviewPanel | undefined;
let pendingConfigPath: string | undefined;
let panelReady = false;
let currentConfigPath: string | undefined;

export function openDesigner(context: vscode.ExtensionContext, configPath?: string): void {
    if (currentPanel) {
        currentPanel.reveal(vscode.ViewColumn.One);
        if (configPath) {
            if (panelReady) void loadConfigIntoPanel(currentPanel, configPath);
            else pendingConfigPath = configPath;
        }
        return;
    }

    pendingConfigPath = configPath;
    const uiRoot = vscode.Uri.joinPath(context.extensionUri, 'src', 'webview', 'ui');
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
    panelReady = false;
    panel.webview.html = getWebviewHtml(panel.webview, uiRoot);

    panel.webview.onDidReceiveMessage(async message => {
        await handleWebviewMessage(panel.webview, message, currentConfigPath);
        if (message.command === 'ready') {
            panelReady = true;
            if (pendingConfigPath) {
                const selectedPath = pendingConfigPath;
                pendingConfigPath = undefined;
                await loadConfigIntoPanel(panel, selectedPath);
            }
        }
    }, undefined, context.subscriptions);

    panel.onDidDispose(() => {
        currentPanel = undefined;
        pendingConfigPath = undefined;
        currentConfigPath = undefined;
        panelReady = false;
    }, undefined, context.subscriptions);
}

async function loadConfigIntoPanel(panel: vscode.WebviewPanel, configPath: string): Promise<void> {
    try {
        const bundle = await getProjectBundle(configPath);
        currentConfigPath = configPath;
        await panel.webview.postMessage({ command: 'loadProject', bundle });
        vscode.window.showInformationMessage(`Đã nạp ${bundle.configName}`);
    } catch (error) {
        vscode.window.showErrorMessage(`Không thể nạp Config: ${String(error)}`);
    }
}

function getWebviewHtml(webview: vscode.Webview, uiRoot: vscode.Uri): string {
    const htmlPath = vscode.Uri.joinPath(uiRoot, 'index.html');
    const cssUri = webview.asWebviewUri(vscode.Uri.joinPath(uiRoot, 'css', 'style.css'));
    const appUri = webview.asWebviewUri(vscode.Uri.joinPath(uiRoot, 'js', 'app.js'));
    const nonce = randomBytes(16).toString('hex');
    const csp = [
        "default-src 'none'",
        `style-src ${webview.cspSource}`,
        `script-src ${webview.cspSource} 'nonce-${nonce}'`,
        `img-src ${webview.cspSource} https: data:`,
        `font-src ${webview.cspSource} data:`
    ].join('; ');

    return fs.readFileSync(htmlPath.fsPath, 'utf8')
        .replaceAll('{{CSP}}', csp)
        .replaceAll('{{NONCE}}', nonce)
        .replaceAll('{{CSS_URI}}', cssUri.toString())
        .replaceAll('{{APP_URI}}', appUri.toString());
}
