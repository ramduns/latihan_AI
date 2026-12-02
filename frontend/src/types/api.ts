export type ThemeMode = 'light' | 'dark';
export type UserRole = 'creator' | 'admin';
export type ItemStatus = 'draft' | 'published';
export type MediaType = 'image' | 'video';

export interface SocialLinks {
  github?: string;
  linkedin?: string;
  dribbble?: string;
  behance?: string;
  instagram?: string;
  website?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  username: string | null;
  role: UserRole;
  theme: ThemeMode;
}

export interface ProfileMe extends AuthUser {
  display_name: string | null;
  headline: string | null;
  bio: string | null;
  avatar_url: string | null;
  social_links: SocialLinks;
  storage_used_bytes: number;
  storage_quota_bytes: number;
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

export interface MediaAsset {
  id: string;
  portfolio_item_id: string;
  media_type: MediaType;
  is_primary: boolean;
  url: string;
  mime_type: string;
  size_bytes: number;
  display_order: number;
}

export interface PortfolioItem {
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
  published_at: string | null;
  created_at: string;
  updated_at: string;
  tags: string[];
  media: MediaAsset[];
}

export interface ContactMessage {
  id: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface AnalyticsSummary {
  published_count: number;
  draft_count: number;
  unread_messages: number;
  total_views: number;
  views_last_period: number;
  top_items: Array<{
    id: string;
    title: string;
    slug: string;
    views: number;
  }>;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
}
