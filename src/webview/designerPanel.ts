
import * as vscode from 'vscode';
import * as path from 'path';
import { randomBytes } from 'crypto';

import { handleWebviewMessage } from './messageHandler';

let currentPanel: vscode.WebviewPanel | undefined;

export function openDesigner(context: vscode.ExtensionContext): void {
    if (currentPanel) {
        currentPanel.reveal(vscode.ViewColumn.One);
        return;
    }

    const panel = vscode.window.createWebviewPanel(
        'awsGlueConfigDesigner',
        'AWS Glue Config Studio',
        vscode.ViewColumn.One,
        {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: [
                vscode.Uri.joinPath(context.extensionUri, 'src', 'webview', 'ui')
            ]
        }
    );

    currentPanel = panel;

    panel.webview.html = getWebviewHtml(
        panel.webview,
        context.extensionUri
    );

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
    extensionUri: vscode.Uri
): string {
    const uiPath = vscode.Uri.joinPath(
        extensionUri,
        'src',
        'webview',
        'ui'
    );

    const cssUri = webview.asWebviewUri(
        vscode.Uri.joinPath(uiPath, 'css', 'style.css')
    );

    const appUri = webview.asWebviewUri(
        vscode.Uri.joinPath(uiPath, 'js', 'app.js')
    );

    const nonce = randomBytes(16).toString('hex');

    const csp = [
        "default-src 'none'",
        `style-src ${webview.cspSource}`,
        `script-src 'nonce-${nonce}'`,
        `img-src ${webview.cspSource} https: data:`,
        "font-src 'self' data:"
    ].join('; ');

    return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">

    <meta
        http-equiv="Content-Security-Policy"
        content="${csp}"
    >

    <meta
        name="viewport"
        content="width=device-width, initial-scale=1.0"
    >

    <title>AWS Glue Config Studio</title>

    <link rel="stylesheet" href="${cssUri}">
</head>

<body>
    <div id="app">
        <header class="app-header">
            <div class="app-title">
                <h1>AWS Glue Config Studio</h1>
            </div>

            <div class="toolbar">
                <button id="btnLoad">Load JSON</button>
                <button id="btnPreview">JSON Preview</button>
                <button id="btnExport">Export JSON</button>
            </div>
        </header>

        <section class="job-toolbar">
            <label>
                Job Name
                <input id="jobName" type="text">
            </label>

            <label>
                Product Code
                <input id="productCode" type="text">
            </label>

            <label>
                Business Type
                <input id="businessType" type="text">
            </label>

            <label>
                Execution Order
                <input id="executionOrder" type="number" min="1">
            </label>

            <label class="active-control">
                <input id="jobActive" type="checkbox">
                Active
            </label>
        </section>

        <main class="designer-layout">

            <section class="panel source-panel">
                <div class="panel-header">
                    <h2>Sources</h2>

                    <button id="btnAddSource">+ Add Source</button>
                </div>

                <input
                    id="sourceSearch"
                    type="search"
                    placeholder="Search source..."
                >

                <div id="sourceList"></div>
            </section>

            <section class="panel logic-panel">
                <div class="panel-header">
                    <h2>Logic Setup</h2>
                </div>

                <div id="logicPanel"></div>
            </section>

            <section class="panel target-panel">
                <div class="panel-header">
                    <h2>Target</h2>
                </div>

                <div id="targetPanel">
                    <div class="target-settings">
                        <label>
                            Target Type
                            <input id="targetType" type="text">
                        </label>

                        <label>
                            Database
                            <input id="targetDatabase" type="text">
                        </label>

                        <label>
                            Table
                            <input id="targetTable" type="text">
                        </label>

                        <label>
                            S3 Location
                            <input id="s3Location" type="text">
                        </label>

                        <label>
                            Remove Duplicate
                            <input id="removeDuplicate" type="text">
                        </label>
                    </div>

                    <div class="target-columns-header">
                        <h3>Target Columns</h3>
                        <button id="btnAddTargetColumn">
                            + Add Column
                        </button>
                    </div>

                    <div id="targetColumns"></div>
                </div>
            </section>

        </main>

        <footer class="app-footer">
            <span id="sourceCount">0 Sources</span>
            <span id="targetCount">0 Columns</span>
        </footer>
    </div>

    <script
        nonce="${nonce}"
        id="initial-state"
        type="application/json"
    >{}</script>

    <script
        nonce="${nonce}"
        type="module"
        src="${appUri}"
    ></script>
</body>
</html>`;
}
