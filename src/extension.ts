import * as vscode from 'vscode';
import * as path from 'path';
import { promises as fs } from 'fs';
import sharp from 'sharp';

const DEFAULT_ICON_SIZES = [16, 24, 32, 48, 64, 72, 96, 128, 256, 512, 1024];
const SUPPORTED_FORMATS = ['png', 'jpg', 'jpeg', 'svg', 'webp'];

export function activate(context: vscode.ExtensionContext) {
	console.log('Extension "electron-icons" activated');

	const generateIconsDisposable = vscode.commands.registerCommand(
		'electron-icons.generateIcons',
		async () => {
			try {
				const config = vscode.workspace.getConfiguration('electron-icons');
				const filenameTemplate = config.get<string>(
					'filenameTemplate',
					'icon-{size}x{size}.png'
				);
				const iconSizes = getConfiguredSizes(config);

				const sourceUri = await askForSourceImage();
				if (!sourceUri) {
					return;
				}

				const outputDir = await askForOutputDirectory(sourceUri);
				if (!outputDir) {
					return;
				}

				await ensureDirectory(outputDir);

				await vscode.window.withProgress(
					{
						location: vscode.ProgressLocation.Notification,
						title: '正在生成 Electron 图标…',
						cancellable: false
					},
					async (progress) => {
						let completed = 0;
						const total = iconSizes.length;

						await Promise.all(
							iconSizes.map(async (size) => {
								const fileName = resolveFileName(filenameTemplate, size);
								const outputPath = path.join(outputDir, fileName);

								await sharp(sourceUri.fsPath)
									.resize(size, size, {
										fit: 'contain',
										background: { r: 0, g: 0, b: 0, alpha: 0 }
									})
									.png()
									.toFile(outputPath);

								completed += 1;
								progress.report({
									message: `已生成 ${completed}/${total} 个尺寸`,
									increment: (1 / total) * 100
								});
							})
						);
					}
				);

				vscode.window.showInformationMessage(
					`生成完成，图标已保存到: ${outputDir}`
				);
			} catch (error) {
				const message =
					error instanceof Error ? error.message : String(error);
				vscode.window.showErrorMessage(
					`生成图标时出错：${message}`
				);
			}
		}
	);

	context.subscriptions.push(generateIconsDisposable);
}

export function deactivate() {}

async function askForSourceImage(): Promise<vscode.Uri | undefined> {
	const source = await vscode.window.showOpenDialog({
		canSelectMany: false,
		canSelectFiles: true,
		canSelectFolders: false,
		openLabel: '选择源图片',
		filters: {
			Images: SUPPORTED_FORMATS
		}
	});

	if (!source || source.length === 0) {
		return undefined;
	}

	const selected = source[0];
	const ext = path.extname(selected.fsPath).replace('.', '').toLowerCase();
	if (!SUPPORTED_FORMATS.includes(ext)) {
		await vscode.window.showErrorMessage(
			`不支持的图片格式：${ext}，请使用 ${SUPPORTED_FORMATS.join(', ')}`
		);
		return undefined;
	}

	return selected;
}

async function askForOutputDirectory(source: vscode.Uri): Promise<string | undefined> {
	const defaultDir = path.dirname(source.fsPath);
	const folderPick = await vscode.window.showOpenDialog({
		canSelectMany: false,
		canSelectFiles: false,
		canSelectFolders: true,
		defaultUri: vscode.Uri.file(defaultDir),
		openLabel: '选择输出目录（或取消使用默认目录）',
		title: '选择保存图标的文件夹'
	});

	if (!folderPick || folderPick.length === 0) {
		const fallback = path.join(defaultDir, 'electron-icons');
		const useDefault = await vscode.window.showInformationMessage(
			`未选择目录，是否使用默认输出路径？\n${fallback}`,
			'使用',
			'取消'
		);
		return useDefault === '使用' ? fallback : undefined;
	}

	return folderPick[0].fsPath;
}

async function ensureDirectory(dirPath: string): Promise<void> {
	await fs.mkdir(dirPath, { recursive: true });
}

function getConfiguredSizes(config: vscode.WorkspaceConfiguration): number[] {
	const sizesInput = config.get<string | undefined>('sizesInput');
	if (!sizesInput) {
		return DEFAULT_ICON_SIZES;
	}

	const parsed = sizesInput
		.split('|')
		.map((part) => Number(part.trim()))
		.filter((value) => Number.isFinite(value) && value > 0);

	const uniqueSorted = Array.from(new Set(parsed)).sort((a, b) => a - b);
	const selected = uniqueSorted.length > 0 ? uniqueSorted : DEFAULT_ICON_SIZES;

	return selected;
}

function resolveFileName(template: string, size: number): string {
	const sizeStr = String(size);
	const hasPlaceholder = template.includes('{size}');
	const filled = hasPlaceholder
		? template.replaceAll('{size}', sizeStr)
		: `${template}-${sizeStr}`;

	// Guard against accidentally creating directories or empty filenames.
	const fileName = path.basename(filled);
	return fileName.length > 0 ? fileName : `icon-${sizeStr}x${sizeStr}.png`;
}
