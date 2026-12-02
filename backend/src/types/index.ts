export type UserRole = 'creator' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type ThemeMode = 'light' | 'dark';
export type ItemStatus = 'draft' | 'published';
export type MediaType = 'image' | 'video';
export type AnalyticsEventType = 'profile_view' | 'item_view' | 'project_click';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

export interface SocialLinks {
  github?: string;
  linkedin?: string;
  dribbble?: string;
  behance?: string;
  instagram?: string;
  website?: string;
}

export interface UserRecord {
  id: string;
  email: string;
  password_hash: string | null;
  full_name: string;
  username: string | null;
  display_name: string | null;
  headline: string | null;
  bio: string | null;
  avatar_url: string | null;
  social_links: SocialLinks;
  theme: ThemeMode;
  role: UserRole;
  status: UserStatus;
  email_verified: boolean;
  storage_used_bytes: number;
  created_at: Date;
  updated_at: Date;
}

export interface PublicProfile {
  username: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  avatar_url: string | null;
  social_links: SocialLinks;
  theme: ThemeMode;
}

export interface MediaAssetRecord {
  id: string;
  portfolio_item_id: string;
  user_id: string;
  media_type: MediaType;
  is_primary: boolean;
  storage_key: string;
  url: string;
  mime_type: string;
  size_bytes: number;
  display_order: number;
  created_at: Date;
}

export interface PortfolioItemRecord {
  id: string;
  user_id: string;
  title: string;
  slug: string;
  summary: string | null;
  description: string;
  category: string;
  project_url: string | null;
  status: ItemStatus;
  display_order: number;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
  tags?: string[];
  media?: MediaAssetRecord[];
}

export interface ContactMessageRecord {
  id: string;
  recipient_user_id: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: Date;
}

export interface QueryResultRow {
  [column: string]: unknown;
}

export interface DbQueryResult<T = QueryResultRow> {
  rows: T[];
  rowCount: number | null;
}

export interface DbClient {
  query<T = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<DbQueryResult<T>>;
}

export interface DbPool extends DbClient {
  withTransaction<T>(fn: (client: DbClient) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}
