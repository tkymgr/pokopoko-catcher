export type ToyKind = 'rabbit' | 'bear' | 'sheep' | 'dragon' | 'melon-soda-penguin' | 'caramel-fox' | 'banana-giraffe' | 'dandelion-lion';
export type Phase = 'idle' | 'aligning' | 'descending' | 'closing' | 'lifting' | 'carrying' | 'releasing' | 'falling' | 'returning' | 'success' | 'miss';

export interface ToyDefinition {
  kind: ToyKind;
  name: string;
  description: string;
  color: string;
  asset: string;
}

export interface Progress {
  version: 1;
  collection: Record<ToyKind, number>;
  settings: { sound: boolean; assist: boolean };
  attempts: number;
  grabs: number;
  catches: number;
  slips: number;
  lastAttemptSlipped: boolean;
}

export interface Toy {
  id: string;
  kind: ToyKind;
  x: number;
  y: number;
  rotation: number;
}

export interface RoundResult {
  outcome: 'catch' | 'slip' | 'empty';
  kind: ToyKind | null;
  round: number;
}

export interface GameState {
  phase: Phase;
  claw: { x: number; y: number; open: number };
  toys: Toy[];
  heldId: string | null;
  fallingId: string | null;
  targetId: string | null;
  phaseTime: number;
  round: number;
  result: RoundResult | null;
  pendingResult: RoundResult | null;
  progress: Progress;
  aimX: number;
  grabQueued: boolean;
  randomRoll: number;
  descendY: number;
  carryStartX: number;
  returnStartX: number;
  returnStartY: number;
  /** Radians and radians/second; getClawPose exposes SVG degrees. */
  swingAngle: number;
  swingVelocity: number;
  carriageVelocityX: number;
  carriageVelocityY: number;
  manualMoved: boolean;
  gripStrength: number;
  gripLoad: number;
  gripSlip: number;
  gripOffset: number;
  heldVelocityX: number;
  heldVelocityY: number;
  fallVelocity: number;
  fallVelocityX: number;
  fallRotationVelocity: number;
  fallWasSlip: boolean;
  fallEnteredChute: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LoadProgressResult {
  progress: Progress;
  status: 'fresh' | 'loaded' | 'invalid' | 'unavailable';
  recovered: boolean;
  error?: string;
}
