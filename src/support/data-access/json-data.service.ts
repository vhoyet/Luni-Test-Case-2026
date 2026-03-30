import { Injectable } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CatalogData, UsersData } from '../entities/entities';

@Injectable()
export class JsonDataService {
  loadCatalog(): CatalogData {
    return this.readJsonFile<CatalogData>('catalog.json');
  }

  loadUsers(): UsersData {
    return this.readJsonFile<UsersData>('users.json');
  }

  private readJsonFile<T>(fileName: string): T {
    const filePath = join(process.cwd(), 'data', fileName);
    const fileContents = readFileSync(filePath, 'utf-8');
    return JSON.parse(fileContents) as T;
  }
}
