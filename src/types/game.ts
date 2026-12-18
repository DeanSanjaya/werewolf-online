export type Role =
  | 'werewolf'
  | 'alpha_wolf'
  | 'villager'
  | 'seer'
  | 'doctor'
  | 'hunter'
  | 'witch'
  | 'mayor'
  | 'jester';

export type Team = 'werewolf' | 'village' | 'jester';

export type GamePhase =
  | 'LOBBY'
  | 'ROLE_REVEAL'
  | 'NIGHT'
  | 'DAY_ANNOUNCE'
  | 'HUNTER_SHOT'
  | 'DAY_DISCUSSION'
  | 'DAY_VOTING'
  | 'DAY_RESULT'
  | 'GAME_OVER';

export type ChatChannel = 'public' | 'werewolf' | 'dead';

export type AvatarGender = 'male' | 'female';
export type AvatarEyeStyle = 'normal' | 'happy' | 'sharp' | 'sleepy' | 'wink' | 'wide';
export type AvatarNoseStyle = 'small' | 'round' | 'pointed' | 'button' | 'line';
export type AvatarMouthStyle = 'smile' | 'smirk' | 'open' | 'serious' | 'fangs' | 'cat';
export type AvatarHairStyle =
  | 'short'
  | 'spiky'
  | 'undercut'
  | 'messy'
  | 'curtain'
  | 'curly'
  | 'mohawk'
  | 'bald'
  | 'long'
  | 'wavy'
  | 'ponytail'
  | 'twintails'
  | 'bob'
  | 'bun_double'
  | 'hime'
  | 'hijab';
export type AvatarAccessory =
  | 'none'
  | 'strawhat'
  | 'konoha'
  | 'gojo_blindfold'
  | 'tanjiro_earrings'
  | 'scouter'
  | 'kitsune_mask'
  | 'cat_ears'
  | 'halo'
  | 'glasses'
  | 'sunglasses'
  | 'scar'
  | 'eyepatch'
  | 'bandaid'
  | 'blush'
  | 'goatee'
  | 'earrings'
  | 'hair_ribbon'
  | 'flower_pin';

export interface AvatarConfig {
  gender: AvatarGender;
  skinColor: string;
  bgColor: string;
  eyeStyle: AvatarEyeStyle;
  noseStyle: AvatarNoseStyle;
  mouthStyle: AvatarMouthStyle;
  hairStyle: AvatarHairStyle;
  hairColor: string;
  accessory: AvatarAccessory;
}

export interface PlayerReaction {
  emoji: string;
  timestamp: number;
  expiresAt: number;
}

export interface Player {
  id: string;
  name: string;
  isHost: boolean;
  isBot: boolean;
  alive: boolean;
  role: Role | null;
  avatar: AvatarConfig;
  joinedAt: number;
  eliminatedAt?: number;
  eliminatedBy?: 'werewolf' | 'vote' | 'hunter' | 'witch';
}

export interface RoomSettings {
  /** 0 = auto-balance based on player count */
  werewolfCount: number;
  enableAlphaWolf: boolean;
  enableSeer: boolean;
  enableDoctor: boolean;
  enableWitch: boolean;
  enableHunter: boolean;
  enableMayor: boolean;
  enableJester: boolean;
  nightDurationSec: number;
  discussionDurationSec: number;
  votingDurationSec: number;
}

export interface NightActions {
  /** werewolfPlayerId -> targetPlayerId */
  werewolfVotes: Record<string, string>;
  /** targetPlayerId selected by doctor this night */
  doctorTarget: string | null;
  /** targetPlayerId inspected by seer this night */
  seerTarget: string | null;
  /** private inspection result for seer */
  seerResult: { targetId: string; targetName: string; isWerewolf: boolean } | null;
  /** set to true if seer already acted this night */
  seerActed: boolean;
  /** set to true if doctor already acted this night */
  doctorActed: boolean;
  /** witch action for this night */
  witchAction: 'heal' | 'poison' | 'skip' | null;
  witchTarget: string | null;
  witchActed: boolean;
}

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  playerId: string;
  playerName: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface GameEventLog {
  id: string;
  round: number;
  phase: GamePhase;
  text: string;
  timestamp: number;
}

export interface RoomState {
  code: string;
  version: number;
  phase: GamePhase;
  round: number;
  phaseEndsAt: number | null;
  createdAt: number;
  updatedAt: number;
  settings: RoomSettings;
  players: Player[];
  /** Strictly server-side secret tokens: playerId -> token */
  playerTokens: Record<string, string>;
  nightActions: NightActions;
  /** Prevents doctor from protecting same target 2 nights in a row */
  lastDoctorTarget: string | null;
  /** Witch single-use potions across the entire match */
  witchHealUsed: boolean;
  witchPoisonUsed: boolean;
  /** Summary of last night resolution */
  lastNightSummary: {
    killedId: string | null;
    saved: boolean;
    message: string;
  } | null;
  /** playerId -> targetPlayerId | 'SKIP' */
  dayVotes: Record<string, string>;
  /** playerIds who voted to skip discussion early */
  discussionSkipVotes: string[];
  /** Summary of last day voting resolution */
  lastDaySummary: {
    eliminatedId: string | null;
    tie: boolean;
    skipped: boolean;
    message: string;
  } | null;
  /** Hunter pending final shot */
  pendingHunterId: string | null;
  hunterNextPhase: 'DAY_DISCUSSION' | 'NIGHT' | null;
  winner: Team | null;
  winnerPlayerId: string | null;
  chat: ChatMessage[];
  logs: GameEventLog[];
  reactions: Record<string, PlayerReaction>;
}

export interface PublicPlayerView {
  id: string;
  name: string;
  isHost: boolean;
  isBot: boolean;
  alive: boolean;
  avatar: AvatarConfig;
  /** Only revealed for self, fellow werewolves (if viewer is werewolf), dead players (if configured), or GAME_OVER */
  role: Role | null;
  eliminatedBy?: 'werewolf' | 'vote' | 'hunter' | 'witch';
}

export interface ClientRoomView {
  code: string;
  version: number;
  phase: GamePhase;
  round: number;
  phaseEndsAt: number | null;
  settings: RoomSettings;
  me: {
    id: string;
    name: string;
    isHost: boolean;
    alive: boolean;
    role: Role | null;
  };
  players: PublicPlayerView[];
  /** Visible only to werewolves during NIGHT */
  werewolfVotes?: Record<string, string>;
  /** Visible only to doctor during NIGHT */
  myDoctorTarget?: string | null;
  /** Doctor cannot protect this player again tonight */
  lastDoctorTarget?: string | null;
  /** Visible only to seer */
  seerResult?: { targetId: string; targetName: string; isWerewolf: boolean } | null;
  /** Visible only to witch */
  witchHealUsed?: boolean;
  witchPoisonUsed?: boolean;
  myWitchAction?: { mode: 'heal' | 'poison' | 'skip'; targetId: string | null } | null;
  /** Whether viewer has completed their night action */
  hasActedTonight: boolean;
  /** Day voting map (only visible during DAY_VOTING / DAY_RESULT / GAME_OVER) */
  dayVotes: Record<string, string>;
  discussionSkipVotes: string[];
  lastNightSummary: RoomState['lastNightSummary'];
  lastDaySummary: RoomState['lastDaySummary'];
  pendingHunterId: string | null;
  winner: Team | null;
  winnerPlayerId: string | null;
  chat: ChatMessage[];
  logs: GameEventLog[];
  reactions: Record<string, PlayerReaction>;
  storageMode: 'redis' | 'memory';
  realtimeMode: 'pusher' | 'polling';
}

export type RoomActionPayload =
  | { type: 'START_GAME' }
  | { type: 'UPDATE_SETTINGS'; settings: Partial<RoomSettings> }
  | { type: 'UPDATE_AVATAR'; avatar: AvatarConfig }
  | { type: 'SEND_REACTION'; emoji: string }
  | { type: 'ADD_BOT' }
  | { type: 'REMOVE_PLAYER'; targetId: string }
  | { type: 'NIGHT_ACTION'; targetId: string; mode?: 'heal' | 'poison' | 'skip' }
  | { type: 'SKIP_DISCUSSION' }
  | { type: 'DAY_VOTE'; targetId: string }
  | { type: 'HUNTER_SHOT'; targetId: string }
  | { type: 'SEND_CHAT'; channel: ChatChannel; text: string }
  | { type: 'REMATCH' }
  | { type: 'LEAVE_ROOM' };
