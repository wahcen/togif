import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

export interface Workspace {
  root: string;
  input: string;
  frames: string;
  output: string;
}

export async function createWorkspace(): Promise<Workspace> {
  const root = await mkdtemp(path.join(tmpdir(), 'togif-'));
  return {
    root,
    input: path.join(root, 'input'),
    frames: path.join(root, 'frames'),
    output: path.join(root, 'output')
  };
}

export async function cleanupWorkspace(workspace: Workspace): Promise<void> {
  await rm(workspace.root, { recursive: true, force: true });
}
