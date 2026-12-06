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
  moderation_note: string | null;
  media_revision: number;
  search_text: string;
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
  parent_id: string | null;
  created_at: string;
  updated_at: string;
  edited_at: string | null;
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
  experience_id: string | null;
  user_id: string;
  entity_type: "experience" | "plant";
  plant_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportRow {
  id: string;
  reporter_id: string;
  target_type: "experience" | "comment" | "media" | "plant";
  target_id: string;
  reason: string;
  reason_code: "spam" | "harassment" | "misinformation" | "copyright" | "inappropriate" | "other";
  note: string | null;
  status: "pending" | "resolved" | "dismissed";
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  actor_id: string | null;
  notification_type:
    | "comment"
    | "reaction_helpful"
    | "reaction_try"
    | "experience_approved"
    | "experience_rejected"
    | "experience_hidden"
    | "comment_hidden"
    | "media_hidden";
  entity_type: "experience" | "comment";
  entity_id: string;
  dedupe_key: string;
  created_at: string;
  read_at: string | null;
}

export interface CommunityExperienceRow {
  id: string;
  user_id: string;
  username: string | null;
  avatar_url: string | null;
  avatar_alt_text: string | null;
  plant_id: string;
  plant_slug: string;
  plant_name: string;
  plant_type: string;
  title: string;
  body: string;
  sown_at: string;
  result: ExperienceRow["result"];
  moon_phase_at_sowing: string | null;
  moon_illumination: number | null;
  country_code: string | null;
  region: string | null;
  created_at: string;
  image_url: string | null;
  image_alt_text: string | null;
  image_attribution: string | null;
  helpful_count: number;
  try_count: number;
  comment_count: number;
}

export interface CommunityCommentRow {
  id: string;
  experience_id: string;
  user_id: string;
  username: string | null;
  avatar_url: string | null;
  body: string | null;
  status: ContentStatus;
  parent_id: string | null;
  created_at: string;
  edited_at: string | null;
}

export interface CommunitySettingsRow {
  setting_key: string;
  setting_value: number;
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
      notifications: Table<NotificationRow>;
      community_settings: Table<CommunitySettingsRow>;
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
      normalize_community_search: {
        Args: { input_text: string };
        Returns: string;
      };
      save_community_experience: {
        Args: {
          p_experience_id: string | null;
          p_plant_id: string;
          p_title: string;
          p_body: string;
          p_sown_at: string;
          p_result: ExperienceRow["result"];
          p_tips: string | null;
          p_country_code: string | null;
          p_region: string | null;
          p_media: Json;
        };
        Returns: string;
      };
      get_community_feed: {
        Args: {
          p_limit?: number;
          p_offset?: number;
          p_sort?: string;
          p_plant_id?: string | null;
          p_plant_type?: string | null;
          p_season?: string | null;
          p_hemisphere?: string;
          p_phase?: string | null;
          p_country_code?: string | null;
          p_climate?: string | null;
          p_result?: string | null;
          p_near_country?: string | null;
          p_favorites_only?: boolean;
          p_search?: string | null;
        };
        Returns: CommunityExperienceRow[];
      };
      get_experience_comments: {
        Args: { p_experience_id: string; p_offset?: number; p_limit?: number };
        Returns: CommunityCommentRow[];
      };
      get_experience_interaction_counts: {
        Args: { p_experience_id: string };
        Returns: { helpful_count: number; try_count: number; comment_count: number }[];
      };
      get_public_plant_moon_stats: {
        Args: { p_plant_id: string };
        Returns: {
          moon_phase_at_sowing: string;
          total_count: number;
          success_count: number;
        }[];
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
