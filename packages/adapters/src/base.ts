export interface InstallResult {
  ok: boolean;
  message: string;
  filesModified: string[];
}

export interface HealthReport {
  ok: boolean;
  lastEventAt: string | null;
  eventCount24h: number;
  errors: string[];
}

export interface ToolAdapter {
  readonly name: string;
  install(repoPath: string): Promise<InstallResult>;
  uninstall(repoPath: string): Promise<void>;
  isInstalled(repoPath: string): Promise<boolean>;
  health(): Promise<HealthReport>;
}

export const UCMP_MARKER_START = '<!-- contextforge:ucmp:start -->';
export const UCMP_MARKER_END = '<!-- contextforge:ucmp:end -->';

export function wrapBlock(content: string): string {
  return `${UCMP_MARKER_START}\n${content}\n${UCMP_MARKER_END}`;
}

export function hasBlock(fileContent: string): boolean {
  return fileContent.includes(UCMP_MARKER_START);
}

export function removeBlock(fileContent: string): string {
  const start = fileContent.indexOf(UCMP_MARKER_START);
  const end = fileContent.indexOf(UCMP_MARKER_END);
  if (start === -1 || end === -1) return fileContent;
  return (fileContent.slice(0, start) + fileContent.slice(end + UCMP_MARKER_END.length)).trim();
}

export function upsertBlock(fileContent: string, newBlock: string): string {
  if (hasBlock(fileContent)) {
    return removeBlock(fileContent) + '\n\n' + wrapBlock(newBlock);
  }
  const trimmed = fileContent.trim();
  return (trimmed ? trimmed + '\n\n' : '') + wrapBlock(newBlock);
}
