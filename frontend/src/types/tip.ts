import type { Equipment } from "./equipment";

export type TipStatus = "PUBLISHED" | "DRAFT" | "ARCHIVED" | (string & {});

export interface TipAuthor {
  idUsers: number;
  username: string;
  badge?: string;
}

export interface Tip {
  idTip: number;
  title: string;
  slug: string;
  summary?: string | null;
  content: string;

  equipment?: Equipment | null;

  youtubeUrl?: string | null;
  mediaUrls: string[];

  helpfulCount: number;
  helpfulByCurrentUser?: boolean;
  status: TipStatus;

  categoryId: number;
  categoryName?: string;
  categoryIcon?: string;

  authorId: number;
  authorUsername?: string;
  authorBadge?: string;
  author?: TipAuthor;

  createdAt: string;
  updatedAt: string;
}

export interface TipCreate {
  title: string;
  summary?: string;
  content: string;

  youtubeUrl?: string;
  mediaUrls?: string[];

  categoryId: number;
  userId: number;

  equipmentId?: number;
  equipmentBrand?: string;
  equipmentModel?: string;
  equipmentYear?: number;
}

export type TipUpdate = Partial<TipCreate>;