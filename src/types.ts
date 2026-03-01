export interface Link {
  id: number;
  code: string;
  original_url: string;
  created_at: string;
  expires_at: string | null;
}

export interface Visit {
  id: number;
  link_id: number;
  visited_at: string;
}

export interface LinkWithStats extends Link {
  visit_count: number;
}

export interface LinkDetail extends LinkWithStats {
  recent_visits: string[];
}

export interface CreateLinkBody {
  url: string;
  customCode?: string;
  expiresIn?: number; // in minutes
}

export interface UpdateLinkBody {
  url?: string;
  expiresIn?: number | null; // null means remove expiration
}
