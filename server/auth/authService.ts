import bcrypt from 'bcrypt';
import { storageV2 as storage } from '../storage-v2';
import { User, InsertUser } from '@shared/schema';

export class AuthService {
  private saltRounds = 10;

  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  async createUserWithPassword(userData: {
    username: string;
    email: string;
    password: string;
    firstName?: string;
    lastName?: string;
    role?: string;
  }): Promise<User> {
    const { password, ...userInfo } = userData;
    const passwordHash = await this.hashPassword(password);
    
    // Generate user ID for username/password auth
    const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const insertUser: InsertUser = {
      id: userId,
      username: userData.username,
      email: userData.email,
      passwordHash,
      authMethod: 'username_password',
      firstName: userData.firstName,
      lastName: userData.lastName,
      role: userData.role as any || 'stakeholder',
    };

    return await storage.upsertUser(insertUser);
  }

  async authenticateUser(username: string, password: string): Promise<User | null> {
    const user = await storage.getUserByUsername(username);
    if (!user || !user.passwordHash) {
      return null;
    }

    const isValid = await this.verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return null;
    }

    return user;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return await storage.getUserByEmail(email);
  }

  async getUserByUsername(username: string): Promise<User | null> {
    return await storage.getUserByUsername(username);
  }

  async checkUserExists(emailOrUsername: string): Promise<boolean> {
    const userByEmail = await this.getUserByEmail(emailOrUsername);
    const userByUsername = await this.getUserByUsername(emailOrUsername);
    return !!(userByEmail || userByUsername);
  }

  async linkAnonymousSubmission(email: string, userId: string): Promise<void> {
    await storage.linkAnonymousSubmissionToUser(email, userId);
  }
}

export const authService = new AuthService();