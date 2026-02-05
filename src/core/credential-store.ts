import { ICredentialStore, ProviderCredentials } from '../types';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';

/**
 * In-memory credential store (for development/testing)
 */
export class InMemoryCredentialStore implements ICredentialStore {
  private credentials: Map<string, ProviderCredentials> = new Map();

  async get(serviceName: string): Promise<ProviderCredentials | null> {
    return this.credentials.get(serviceName) || null;
  }

  async set(serviceName: string, credentials: ProviderCredentials): Promise<void> {
    this.credentials.set(serviceName, credentials);
  }

  async delete(serviceName: string): Promise<void> {
    this.credentials.delete(serviceName);
  }

  async has(serviceName: string): Promise<boolean> {
    return this.credentials.has(serviceName);
  }

  async list(): Promise<string[]> {
    return Array.from(this.credentials.keys());
  }

  clear(): void {
    this.credentials.clear();
  }
}

/**
 * Encrypted file-based credential store
 */
export class EncryptedFileCredentialStore implements ICredentialStore {
  private credentials: Map<string, ProviderCredentials> = new Map();
  private readonly algorithm = 'aes-256-gcm';
  private readonly keyLength = 32;

  constructor(
    private storagePath: string,
    private encryptionKey: string
  ) {
    this.validateKey();
  }

  private validateKey(): void {
    if (this.encryptionKey.length < this.keyLength) {
      throw new Error(`Encryption key must be at least ${this.keyLength} characters`);
    }
  }

  private getKey(): Buffer {
    return crypto.scryptSync(this.encryptionKey, 'salt', this.keyLength);
  }

  private encrypt(text: string): string {
    const iv = crypto.randomBytes(16);
    const key = this.getKey();
    const cipher = crypto.createCipheriv(this.algorithm, key, iv);

    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
  }

  private decrypt(encryptedText: string): string {
    const parts = encryptedText.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format');
    }

    const [ivHex, authTagHex, encrypted] = parts;
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const key = this.getKey();

    const decipher = crypto.createDecipheriv(this.algorithm, key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  async load(): Promise<void> {
    try {
      const encryptedData = await fs.readFile(this.storagePath, 'utf-8');
      const decryptedData = this.decrypt(encryptedData);
      const data = JSON.parse(decryptedData);

      this.credentials = new Map(Object.entries(data));
    } catch (error: any) {
      if (error.code !== 'ENOENT') {
        throw new Error(`Failed to load credentials: ${error.message}`);
      }
      // File doesn't exist yet, that's okay
    }
  }

  async save(): Promise<void> {
    const data = Object.fromEntries(this.credentials);
    const jsonData = JSON.stringify(data, null, 2);
    const encryptedData = this.encrypt(jsonData);

    const dir = path.dirname(this.storagePath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(this.storagePath, encryptedData, 'utf-8');
  }

  async get(serviceName: string): Promise<ProviderCredentials | null> {
    return this.credentials.get(serviceName) || null;
  }

  async set(serviceName: string, credentials: ProviderCredentials): Promise<void> {
    this.credentials.set(serviceName, credentials);
    await this.save();
  }

  async delete(serviceName: string): Promise<void> {
    this.credentials.delete(serviceName);
    await this.save();
  }

  async has(serviceName: string): Promise<boolean> {
    return this.credentials.has(serviceName);
  }

  async list(): Promise<string[]> {
    return Array.from(this.credentials.keys());
  }
}

/**
 * Environment variable credential store
 */
export class EnvCredentialStore implements ICredentialStore {
  private readonly prefix: string;

  constructor(prefix: string = 'API_') {
    this.prefix = prefix;
  }

  private getEnvKey(serviceName: string): string {
    return `${this.prefix}${serviceName.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;
  }

  async get(serviceName: string): Promise<ProviderCredentials | null> {
    const envKey = this.getEnvKey(serviceName);
    const envValue = process.env[envKey];

    if (!envValue) {
      return null;
    }

    try {
      return JSON.parse(envValue);
    } catch {
      // If not JSON, return as simple credential
      return { value: envValue };
    }
  }

  async set(serviceName: string, credentials: ProviderCredentials): Promise<void> {
    const envKey = this.getEnvKey(serviceName);
    process.env[envKey] = JSON.stringify(credentials);
  }

  async delete(serviceName: string): Promise<void> {
    const envKey = this.getEnvKey(serviceName);
    delete process.env[envKey];
  }

  async has(serviceName: string): Promise<boolean> {
    const envKey = this.getEnvKey(serviceName);
    return envKey in process.env;
  }

  async list(): Promise<string[]> {
    return Object.keys(process.env)
      .filter(key => key.startsWith(this.prefix))
      .map(key => key.slice(this.prefix.length).toLowerCase());
  }
}
