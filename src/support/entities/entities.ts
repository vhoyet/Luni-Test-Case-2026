export type EpisodeTier = 'free' | 'premium';

export interface Episode {
  id: string;
  number: number;
  title: string;
  durationSec: number;
  tier: EpisodeTier;
}

export interface Series {
  id: string;
  title: string;
  genre: string;
  episodes: Episode[];
}

export interface WatchHistoryEntry {
  episodeId: string;
  watchedAt: string;
  completedPercent: number;
}

export interface User {
  id: string;
  name: string;
  coinBalance: number;
  unlockedEpisodes: string[];
  watchHistory: WatchHistoryEntry[];
}

export interface CatalogData {
  series: Series[];
}

export interface UsersData {
  users: User[];
}

export interface EpisodeProgress {
  completedPercent: number;
  watchedAt?: string;
}

export type EpisodeStatus = 'free' | 'unlocked' | 'locked';
