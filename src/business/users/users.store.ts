import { Injectable, OnModuleInit } from '@nestjs/common';
import { JsonDataService } from '../../support/data-access/json-data.service';
import { User } from '../../support/entities/entities';

@Injectable()
export class UsersStore implements OnModuleInit {
  private users: User[] = [];

  constructor(private readonly jsonDataService: JsonDataService) {}

  onModuleInit(): void {
    this.users = this.jsonDataService.loadUsers().users;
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
