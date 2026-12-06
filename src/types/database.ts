export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "user" | "moderator" | "admin";
export type ContentStatus = "pending" | "approved" | "rejected" | "hidden";
export type ImageSource = "upload" | "external";

type Table<Row> = {
  Row: { [Key in keyof Row]: Row[Key] };
  Insert: { [Key in keyof Row]?: Row[Key] };
  Update: { [Key in keyof Row]?: Row[Key] };
  Relationships: Array<{
    foreignKeyName: string;
    columns: string[];
    isOneToOne?: boolean;
    referencedRelation: string;
    referencedColumns: string[];
  }>;
};

export interface ProfileRow {
  id: string;
  username: string;
  avatar_url: string | null;
  avatar_attribution: string | null;
  avatar_alt_text: string | null;
  avatar_type: "upload" | "external" | "gallery";
  avatar_source: ImageSource | null;
  city: string | null;
  country_code: string | null;
  region: string | null;
  bio: string | null;
  latitude: number | null;
  longitude: number | null;
  hemisphere: "north" | "south" | "tropical" | null;
  role: UserRole;
  level: number;
  suspended_at: string | null;
  suspended_reason: string | null;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlantRow {
  id: string;
  slug: string;
  common_name: string;
  scientific_name: string | null;
  type: string;
  description: string | null;
  image_url: string | null;
  image_alt_text: string | null;
  image_source: ImageSource | null;
  attribution: string | null;
  moon_phase_recommended: string | null;
  sowing_depth_cm: number | null;
  spacing_cm: number | null;
  days_to_germinate: number | null;
  days_to_harvest: number | null;
  water: string | null;
  light: string | null;
  soil_type: string | null;
  common_pests: string[];
  alternative_names: string[];
  moon_group: "leaf" | "fruit" | "root" | "flower" | "general";
  status: ContentStatus;
  proposed_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlantRegionRow {
  id: string;
  plant_id: string;
  climate_zone: string;
  hemisphere: "north" | "south" | "tropical";
  sowing_months: number[];
  harvest_months: number[];
  sowing_seasons: ("dry" | "rainy")[];
  harvest_seasons: ("dry" | "rainy")[];
  created_at: string;
  updated_at: string;
}

export interface PlantCompanionRow {
  id: string;
  plant_id: string;
  companion_id: string;
  relation: "friend" | "foe";
  created_at: string;
  updated_at: string;
}

export interface ExperienceRow {
  id: string;
  user_id: string;
  plant_id: string;
  title: string;
  body: string;
  sown_at: string;
  moon_phase_at_sowing: string | null;
  moon_illumination: number | null;
  country_code: string | null;
  region: string | null;
  result: "success" | "average" | "failure";
  tips: string | null;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface CommentRow {
  id: string;
  experience_id: string;
  user_id: string;
  body: string;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface ReactionRow {
  id: string;
  experience_id: string;
  user_id: string;
  reaction: "helpful" | "try";
  created_at: string;
  updated_at: string;
}

export interface FavoriteRow {
  id: string;
  experience_id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface ReportRow {
  id: string;
  reporter_id: string;
  target_type: "experience" | "comment" | "media" | "plant";
  target_id: string;
  reason: string;
  status: "pending" | "resolved" | "dismissed";
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CalendarEventRow {
  id: string;
  user_id: string;
  plant_id: string | null;
  event_type: "sow" | "water" | "transplant" | "fertilize" | "harvest" | "other";
  event_date: string;
  notes: string | null;
  completed: boolean;
  repeat_every_days: number | null;
  repeat_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlantFavoriteRow {
  id: string;
  user_id: string;
  plant_id: string;
  created_at: string;
}

export interface PlantEditProposalRow {
  id: string;
  plant_id: string;
  proposed_by: string;
  proposed_changes: Json;
  note: string | null;
  status: "pending" | "approved" | "rejected";
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TipRow {
  id: string;
  title: string;
  body: string;
  category: string;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface ProverbRow {
  id: string;
  saying: string;
  culture: string;
  source: string | null;
  is_tradition: boolean;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface BadgeRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon_url: string | null;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface UserBadgeRow {
  id: string;
  user_id: string;
  badge_id: string;
  awarded_by: string | null;
  awarded_at: string;
  created_at: string;
  updated_at: string;
}

export interface AvatarGalleryRow {
  id: string;
  slug: string;
  name: string;
  asset_url: string;
  category: string;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface MediaRow {
  id: string;
  owner_id: string;
  entity_type: "profile" | "experience" | "plant";
  entity_id: string;
  url: string;
  source: ImageSource;
  width: number | null;
  height: number | null;
  alt_text: string | null;
  attribution: string | null;
  status: ContentStatus;
  created_at: string;
  updated_at: string;
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  table_name: string;
  record_id: string | null;
  old_data: Json | null;
  new_data: Json | null;
  created_at: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: Table<ProfileRow>;
      plants: Table<PlantRow>;
      plant_regions: Table<PlantRegionRow>;
      plant_companions: Table<PlantCompanionRow>;
      plant_favorites: Table<PlantFavoriteRow>;
      plant_edit_proposals: Table<PlantEditProposalRow>;
      experiences: Table<ExperienceRow>;
      comments: Table<CommentRow>;
      reactions: Table<ReactionRow>;
      favorites: Table<FavoriteRow>;
      reports: Table<ReportRow>;
      personal_calendar_events: Table<CalendarEventRow>;
      tips: Table<TipRow>;
      proverbs: Table<ProverbRow>;
      badges: Table<BadgeRow>;
      user_badges: Table<UserBadgeRow>;
      avatar_gallery: Table<AvatarGalleryRow>;
      media: Table<MediaRow>;
      audit_log: Table<AuditLogRow>;
    };
    Views: {
      public_profiles: {
        Row: Pick<
          ProfileRow,
          "id" | "username" | "avatar_url" | "avatar_type" | "country_code" | "bio" | "level"
          | "avatar_attribution" | "avatar_alt_text"
        >;
        Relationships: [];
      };
    };
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
      is_moderator: { Args: Record<string, never>; Returns: boolean };
      get_community_stats: {
        Args: Record<string, never>;
        Returns: { users: number; experiences: number; plants: number }[];
      };
      get_public_experience_previews: {
        Args: { max_results?: number };
        Returns: {
          id: string;
          title: string;
          body_preview: string;
          plant_name: string;
          result: string;
          moon_phase_at_sowing: string | null;
          moon_illumination: number | null;
          image_url: string | null;
          image_alt_text: string | null;
          vote_count: number;
        }[];
      };
      get_public_plant_experience_counts: {
        Args: Record<string, never>;
        Returns: { plant_id: string; experience_count: number }[];
      };
      review_plant_edit_proposal: {
        Args: { p_proposal_id: string; p_approve: boolean };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
