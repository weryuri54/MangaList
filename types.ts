
export enum MangaStatus {
  COMPLETED = 'Completa',
  ONGOING = 'Em andamento',
  INCOMPLETE = 'Incompleta'
}

export interface Volume {
  id: string;
  mangaId: string;
  number: number;
  title?: string;
  releaseYear: number;
  pages: number;
  coverUrl: string;
  pdfUrl?: string;
  notes?: string;
  read: boolean;
}

export interface Manga {
  id: string;
  userId: string;
  title: string;
  author: string;
  publisher: string;
  releaseYear: number;
  genres: string[];
  synopsis: string;
  status: MangaStatus;
  pdfLink?: string;
  notes?: string;
  mainCoverUrl: string;
  favorite: boolean;
  createdAt: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

export interface AppState {
  user: User | null;
  mangas: Manga[];
  volumes: Volume[];
}
