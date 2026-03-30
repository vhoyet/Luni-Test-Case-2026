import { Injectable, OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { User, UsersData } from '../domain/entities';

@Injectable()
export class UsersStore implements OnModuleInit {
  private users: User[] = [];

  onModuleInit(): void {
    const filePath = join(process.cwd(), 'data', 'users.json');
    const fileContents = readFileSync(filePath, 'utf-8');
    const parsedData = JSON.parse(fileContents) as UsersData;
    this.users = parsedData.users;
  }

  findById(userId: string): User | undefined {
    return this.users.find((user) => user.id === userId);
  }

  save(user: User): void {
    const userIndex = this.users.findIndex((currentUser) => currentUser.id === user.id);
    if (userIndex === -1) {
      this.users.push(user);
      return;
    }

    this.users[userIndex] = user;
  }
}
