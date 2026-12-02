import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

export interface StoredFile {
  storageKey: string;
  url: string;
}

export interface StorageProvider {
  save(buffer: Buffer, folder: string, extension: string): Promise<StoredFile>;
  delete(storageKey: string): Promise<void>;
}

export class LocalStorageProvider implements StorageProvider {
  constructor(
    private readonly baseDir: string,
    private readonly publicBaseUrl: string,
  ) {}

  async save(buffer: Buffer, folder: string, extension: string): Promise<StoredFile> {
    const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `${crypto.randomUUID()}.${extension}`;
    const storageKey = `${safeFolder}/${fileName}`;
    const targetDir = path.resolve(this.baseDir, safeFolder);
    const targetPath = path.resolve(targetDir, fileName);

    if (!targetPath.startsWith(path.resolve(this.baseDir))) {
      throw new Error('Invalid storage path.');
    }

    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(targetPath, buffer);

    return {
      storageKey,
      url: `${this.publicBaseUrl.replace(/\/$/, '')}/uploads/${storageKey}`,
    };
  }

  async delete(storageKey: string): Promise<void> {
    const base = path.resolve(this.baseDir);
    const targetPath = path.resolve(base, storageKey);
    if (!targetPath.startsWith(base)) {
      return;
    }
    await fs.rm(targetPath, { force: true });
  }
}
