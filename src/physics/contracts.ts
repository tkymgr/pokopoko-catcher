import type { ToyKind } from '../game/types.ts';

export type Pose = { x: number; y: number; angle: number };
export type Bounds = { left: number; right: number; bottom: number; top: number };
export type PrizePose = Pose & {
  id: string; kind: ToyKind; bounds: Bounds; velocityY: number;
  touchingFinger: boolean;
};
export type CatchEvent = { id: string; kind: ToyKind };
export interface CatcherSnapshot {
  carrier: Pose;
  claw: Pose;
  fingers: Pose[];
  prizes: PrizePose[];
}
export interface CatcherAdapter {
  snapshot(): CatcherSnapshot;
  command(x: number, y: number, closed: boolean, assist: boolean, force:number): void;
  takeCatches(): CatchEvent[];
  removePrize(id: string): void;
  refill(): void;
}
export const CHUTE_SCREEN = { left:780, right:980, center:880 } as const;
export const CABINET = {
  scale: 70, width: 1000, height: 500, floorY: 440,
  homeX: (CHUTE_SCREEN.center - 500) / 70, homeY: 4.8,
  minX: (80 - 500) / 70, maxX: (900 - 500) / 70,
  holeLeft: (CHUTE_SCREEN.left - 500) / 70, holeRight: (CHUTE_SCREEN.right - 500) / 70,
  captureLine: -1.05, hiddenTop: -.35,
} as const;
export const toWorldX = (x: number) => (x - 500) / CABINET.scale;
export const toScreen = (p: Pose): Pose => ({
  x: p.x * CABINET.scale + 500, y: CABINET.floorY - p.y * CABINET.scale, angle: -p.angle,
});
