/** Closing/lifting peaks and sustained holding torque; none of these decides an outcome. */
export interface GripTuning {
  strongChance:number;
  weakForce:number;
  closeForce:number;
  liftForce:number;
  strongForce:number;
  assistForce:number;
}
export const GRIP:Readonly<GripTuning>={strongChance:.01,weakForce:2,closeForce:8.5,liftForce:7,strongForce:12,assistForce:12};
