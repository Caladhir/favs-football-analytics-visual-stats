// Generated from PostgREST OpenAPI metadata. Read-only application client.
export type UUID = string & { readonly __uuid: unique symbol };
export type SofaScoreId = number & { readonly __sofa: unique symbol };
export type Rows = {
  match_managers: {
    match_id: UUID;
    manager_id: UUID;
    team_id: UUID | null;
    side: string;
    created_at: string | null;
  };
  lineups: {
    id: UUID;
    match_id: UUID | null;
    team_id: UUID | null;
    player_id: UUID | null;
    position: string | null;
    jersey_number: number | null;
    is_starting: boolean | null;
    is_captain: boolean | null;
    created_at: string | null;
  };
  match_state: {
    match_id: UUID;
    status: string;
    status_type: string | null;
    minute: number | null;
    home_score: number | null;
    away_score: number | null;
    updated_at: string;
  };
  teams: {
    id: UUID;
    name: string;
    short_name: string | null;
    country: string | null;
    logo_url: string | null;
    created_at: string | null;
    sofascore_id: SofaScoreId | null;
    primary_color: string | null;
    secondary_color: string | null;
    founded: string | null;
    venue: string | null;
    venue_capacity: number | null;
  };
  match_events: {
    id: UUID;
    match_id: UUID;
    minute: number | null;
    event_type: string;
    player_name: string | null;
    team: string;
    description: string | null;
    created_at: string | null;
  };
  formations: {
    id: UUID;
    match_id: UUID | null;
    team_id: UUID | null;
    formation: string;
    created_at: string | null;
  };
  matches: {
    id: UUID;
    home_team: string;
    away_team: string;
    home_score: number | null;
    away_score: number | null;
    start_time: string;
    status: string;
    competition: string | null;
    source: string | null;
    updated_at: string | null;
    minute: number | null;
    status_type: string | null;
    home_color: string | null;
    away_color: string | null;
    current_period_start: number | null;
    competition_id: UUID | null;
    season: string | null;
    round: string | null;
    venue: string | null;
    league_priority: number | null;
    home_team_id: UUID | null;
    away_team_id: UUID | null;
    source_event_id: SofaScoreId | null;
  };
  players_with_totals: {
    id: UUID | null;
    full_name: string | null;
    position: string | null;
    number: number | null;
    team_id: UUID | null;
    nationality: string | null;
    date_of_birth: string | null;
    height_cm: number | null;
    created_at: string | null;
    sofascore_id: SofaScoreId | null;
    total_goals: number | null;
    total_assists: number | null;
    total_matches: number | null;
    total_minutes: number | null;
  };
  average_positions: {
    match_id: UUID;
    player_id: UUID;
    team_id: UUID | null;
    avg_x: number;
    avg_y: number;
    created_at: string | null;
  };
  shots: {
    id: UUID;
    match_id: UUID;
    team_id: UUID | null;
    player_id: UUID | null;
    minute: number | null;
    x: number;
    y: number;
    body_part: string | null;
    situation: string | null;
    outcome: string;
    is_penalty: boolean | null;
    is_own_goal: boolean | null;
    xg: number | null;
    assist_player_id: UUID | null;
    source: string | null;
    source_event_id: SofaScoreId | null;
    source_item_id: number | null;
    created_at: string | null;
  };
  match_stats: {
    match_id: UUID;
    team_id: UUID;
    possession: number | null;
    shots_total: number | null;
    shots_on_target: number | null;
    corners: number | null;
    fouls: number | null;
    offsides: number | null;
    yellow_cards: number | null;
    red_cards: number | null;
    passes: number | null;
    pass_accuracy: number | null;
    xg: number | null;
    saves: number | null;
    updated_at: string | null;
  };
  players: {
    id: UUID;
    full_name: string;
    position: string | null;
    number: number | null;
    team_id: UUID | null;
    nationality: string | null;
    date_of_birth: string | null;
    height_cm: number | null;
    created_at: string | null;
    sofascore_id: SofaScoreId | null;
  };
  competitions: {
    id: UUID;
    name: string;
    country: string | null;
    logo_url: string | null;
    priority: number | null;
    created_at: string | null;
    sofascore_id: SofaScoreId | null;
  };
  matches_with_state: {
    id: UUID | null;
    status: string | null;
    status_type: string | null;
    minute: number | null;
    home_score: number | null;
    away_score: number | null;
    home_team: string | null;
    away_team: string | null;
    start_time: string | null;
    competition: string | null;
    competition_id: UUID | null;
    league_priority: number | null;
    source: string | null;
    source_event_id: SofaScoreId | null;
    match_row_updated_at: string | null;
    state_updated_at: string | null;
  };
  player_stats: {
    id: UUID;
    match_id: UUID | null;
    player_id: UUID | null;
    team_id: UUID | null;
    goals: number | null;
    assists: number | null;
    passes: number | null;
    tackles: number | null;
    rating: number | null;
    minutes_played: number | null;
    is_substitute: boolean | null;
    was_subbed_in: boolean | null;
    was_subbed_out: boolean | null;
    created_at: string | null;
    shots_total: number | null;
    shots_on_target: number | null;
    touches: number | null;
  };
  matches_sorted: {
    id: UUID | null;
    home_team: string | null;
    away_team: string | null;
    home_score: number | null;
    away_score: number | null;
    start_time: string | null;
    status: string | null;
    competition: string | null;
    source: string | null;
    updated_at: string | null;
    minute: number | null;
    status_type: string | null;
    home_color: string | null;
    away_color: string | null;
    current_period_start: number | null;
    competition_id: UUID | null;
    season: string | null;
    round: string | null;
    venue: string | null;
    league_priority: number | null;
    competition_priority: number | null;
    status_priority: number | null;
  };
  managers: {
    id: UUID;
    full_name: string;
    nationality: string | null;
    date_of_birth: string | null;
    team_id: UUID | null;
    created_at: string | null;
    sofascore_id: SofaScoreId | null;
  };
  standings: {
    competition_id: UUID;
    season: string;
    team_id: UUID;
    rank: number | null;
    played: number | null;
    wins: number | null;
    draws: number | null;
    losses: number | null;
    goals_for: number | null;
    goals_against: number | null;
    points: number | null;
    updated_at: string | null;
  };
};
type ViewName = "players_with_totals" | "matches_with_state" | "matches_sorted";
type Links = {
  match_managers: [
    {
      foreignKeyName: string;
      columns: ["match_id"];
      referencedRelation: "matches";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["manager_id"];
      referencedRelation: "managers";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
  ];
  lineups: [
    {
      foreignKeyName: string;
      columns: ["match_id"];
      referencedRelation: "matches";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["player_id"];
      referencedRelation: "players";
      referencedColumns: ["id"];
    },
  ];
  match_state: [
    {
      foreignKeyName: string;
      columns: ["match_id"];
      referencedRelation: "matches";
      referencedColumns: ["id"];
    },
  ];
  teams: [];
  match_events: [
    {
      foreignKeyName: string;
      columns: ["match_id"];
      referencedRelation: "matches";
      referencedColumns: ["id"];
    },
  ];
  formations: [
    {
      foreignKeyName: string;
      columns: ["match_id"];
      referencedRelation: "matches";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
  ];
  matches: [
    {
      foreignKeyName: string;
      columns: ["competition_id"];
      referencedRelation: "competitions";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["home_team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["away_team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
  ];
  players_with_totals: [
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
  ];
  average_positions: [
    {
      foreignKeyName: string;
      columns: ["match_id"];
      referencedRelation: "matches";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["player_id"];
      referencedRelation: "players";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
  ];
  shots: [
    {
      foreignKeyName: string;
      columns: ["match_id"];
      referencedRelation: "matches";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["player_id"];
      referencedRelation: "players";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["assist_player_id"];
      referencedRelation: "players";
      referencedColumns: ["id"];
    },
  ];
  match_stats: [
    {
      foreignKeyName: string;
      columns: ["match_id"];
      referencedRelation: "matches";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
  ];
  players: [
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
  ];
  competitions: [];
  matches_with_state: [
    {
      foreignKeyName: string;
      columns: ["competition_id"];
      referencedRelation: "competitions";
      referencedColumns: ["id"];
    },
  ];
  player_stats: [
    {
      foreignKeyName: string;
      columns: ["match_id"];
      referencedRelation: "matches";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["player_id"];
      referencedRelation: "players";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
  ];
  matches_sorted: [
    {
      foreignKeyName: string;
      columns: ["competition_id"];
      referencedRelation: "competitions";
      referencedColumns: ["id"];
    },
  ];
  managers: [
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
  ];
  standings: [
    {
      foreignKeyName: string;
      columns: ["competition_id"];
      referencedRelation: "competitions";
      referencedColumns: ["id"];
    },
    {
      foreignKeyName: string;
      columns: ["team_id"];
      referencedRelation: "teams";
      referencedColumns: ["id"];
    },
  ];
};
type ReadRelation<K extends keyof Rows> = {
  Row: Rows[K];
  Relationships: Links[K];
};
export type Database = {
  public: {
    Tables: {
      [K in Exclude<keyof Rows, ViewName>]: ReadRelation<K> & {
        Insert: never;
        Update: never;
      };
    };
    Views: { [K in ViewName]: ReadRelation<K> };
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
