import { CABINET, type CatchEvent, type PrizePose } from './contracts.ts';

/** Trigger membership alone never awards a prize. Accept each complete downward passage once. */
export class ChuteTracker {
  private inside = new Set<string>();
  private previous = new Map<string,number>();
  private crossed = new Set<string>();
  private awarded = new Set<string>();
  enter(id: string) { this.inside.add(id); }
  leave(id: string) { this.inside.delete(id); }
  observe(prizes: PrizePose[]): CatchEvent[] {
    const caught: CatchEvent[]=[];
    for(const p of prizes) {
      const old=this.previous.get(p.id);
      this.previous.set(p.id,p.y);
      if(old!==undefined && old>CABINET.captureLine && p.y<=CABINET.captureLine && p.velocityY<0) this.crossed.add(p.id);
      if(this.inside.has(p.id) && this.crossed.has(p.id) && !this.awarded.has(p.id) && p.velocityY<0 &&
        p.bounds.left>=CABINET.holeLeft && p.bounds.right<=CABINET.holeRight && p.bounds.top<=CABINET.hiddenTop) {
        this.awarded.add(p.id); caught.push({id:p.id,kind:p.kind});
      }
    }
    return caught;
  }
}
