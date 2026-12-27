// The one switch for everything that needs an AI model: the agent, writing,
// pictures, videos and clips, on the screens and on the server. Before turning
// it on: a key with a spending limit, and a limit for each workspace.
export const aiEnabled: boolean = false;

// What SocialFLy does not offer for now: Auto Post, Plugs, Integrations,
// Webhooks, Apps and the developer page. The basics are connecting Pages,
// publishing, analytics, groups, sets and teams.
export const extrasEnabled: boolean = false;

export interface PricingInnerInterface {
  current: string;
  name: string; // what people see, the key stays the one in the database
  month_price: number;
  year_price: number;
  channel?: number;
  posts_per_month: number;
  team_members: boolean;
  community_features: boolean;
  featured_by_gitroom: boolean;
  ai: boolean;
  import_from_channels: boolean;
  image_generator?: boolean;
  image_generation_count: number;
  generate_videos: number;
  clipping_minutes: number;
  automation_runs: number; // comment automation runs a month, one run is one person answered on one post
  public_api: boolean;
  webhooks: number;
  autoPost: boolean;
}
export interface PricingInterface {
  [key: string]: PricingInnerInterface;
}
export const pricing: PricingInterface = {
  FREE: {
    current: 'FREE',
    name: 'Free',
    month_price: 0,
    year_price: 0,
    channel: 0,
    image_generation_count: 0,
    posts_per_month: 0,
    team_members: false,
    community_features: false,
    featured_by_gitroom: false,
    ai: false,
    import_from_channels: false,
    image_generator: false,
    public_api: false,
    webhooks: 0,
    autoPost: false,
    generate_videos: 0,
    clipping_minutes: 0,
    automation_runs: 0,
  },
  STANDARD: {
    current: 'STANDARD',
    name: 'Solo',
    month_price: 9,
    year_price: 90,
    channel: 3,
    posts_per_month: 1000000,
    image_generation_count: 0,
    team_members: false,
    ai: false,
    community_features: false,
    featured_by_gitroom: false,
    import_from_channels: true,
    image_generator: false,
    public_api: true,
    webhooks: 2,
    autoPost: false,
    generate_videos: 0,
    clipping_minutes: 0,
    automation_runs: 1000,
  },
  TEAM: {
    current: 'TEAM',
    name: 'Team',
    month_price: 19,
    year_price: 190,
    channel: 10,
    posts_per_month: 1000000,
    image_generation_count: 0,
    community_features: true,
    team_members: true,
    featured_by_gitroom: true,
    ai: false,
    import_from_channels: true,
    image_generator: false,
    public_api: true,
    webhooks: 10,
    autoPost: extrasEnabled,
    generate_videos: 0,
    clipping_minutes: 0,
    automation_runs: 3000,
  },
  PRO: {
    current: 'PRO',
    name: 'Agency',
    month_price: 49,
    year_price: 490,
    channel: 50,
    posts_per_month: 1000000,
    image_generation_count: 0,
    community_features: true,
    team_members: true,
    featured_by_gitroom: true,
    ai: false,
    import_from_channels: true,
    image_generator: false,
    public_api: true,
    webhooks: 30,
    autoPost: extrasEnabled,
    generate_videos: 0,
    clipping_minutes: 0,
    automation_runs: 10000,
  },
  ULTIMATE: {
    current: 'ULTIMATE',
    name: 'Partner',
    month_price: 0,
    year_price: 0,
    channel: 100,
    posts_per_month: 1000000,
    image_generation_count: aiEnabled ? 500 : 0,
    community_features: true,
    team_members: true,
    featured_by_gitroom: true,
    ai: aiEnabled,
    import_from_channels: true,
    image_generator: aiEnabled,
    public_api: true,
    webhooks: 10000,
    autoPost: extrasEnabled,
    generate_videos: aiEnabled ? 60 : 0,
    clipping_minutes: aiEnabled ? 600 : 0,
    automation_runs: 30000,
  },
};

// the plans people can buy, in order. ULTIMATE is the free partner account: only
// an admin can give it, so it must never be accepted from a checkout request.
export const soldPlans = ['STANDARD', 'TEAM', 'PRO'] as const;

export const planName = (tier?: string | null) =>
  (tier && pricing[tier.toUpperCase()]?.name) || tier || '';
