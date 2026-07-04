/**
 * Shared Type Definitions for Secure Image Sharing App
 */

export type PrivacyType = 'public' | 'private' | 'password';

export type ExpirationType = 'never' | '5m' | '1h' | '24h';

export interface ImageItem {
  id: string;
  name: string;
  ownerId: string;
  ownerName: string;
  base64Data: string; // Dynamic base64 image or preloaded source URL
  privacy: PrivacyType;
  password?: string; // Stored password if password-protected
  expiration: ExpirationType;
  expiresAt?: number; // timestamp in ms (undefined means never)
  createdAt: number;
  views: number;
  size: string;
}

export interface User {
  id: string;
  email: string;
  username: string;
  password?: string; // Omitted on clients
}

export interface Session {
  token: string;
  userId: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface APIResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}
