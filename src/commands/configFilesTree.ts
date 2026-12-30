import * as vscode from 'vscode';
import { getConfigFiles, ConfigFileInfo } from '../services/sourceCatalog';

export class ConfigFilesTreeProvider implements vscode.TreeDataProvider<ConfigFileItem> {
    private readonly emitter = new vscode.EventEmitter<ConfigFileItem | undefined | void>();
    readonly onDidChangeTreeData = this.emitter.event;

    refresh(): void {
        this.emitter.fire();
    }

    getTreeItem(element: ConfigFileItem): vscode.TreeItem {
        return element;
    }

    async getChildren(): Promise<ConfigFileItem[]> {
        try {
            const files = await getConfigFiles();
            return files.map(file => new ConfigFileItem(file));
        } catch (error) {
            vscode.window.showErrorMessage(`Không thể tải danh sách Config: ${String(error)}`);
            return [];
        }
    }
}

export class ConfigFileItem extends vscode.TreeItem {
    constructor(readonly file: ConfigFileInfo) {
        super(file.name, vscode.TreeItemCollapsibleState.None);
        this.description = file.productCode || undefined;
        this.tooltip = file.filePath;
        this.contextValue = 'awsGlueConfigFile';
        this.iconPath = new vscode.ThemeIcon('json');
        this.command = {
            command: 'awsGlueConfigStudio.openConfig',
            title: 'Load Config',
            arguments: [file.filePath]
        };
    }
}
