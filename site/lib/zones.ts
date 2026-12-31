// Left and right are the car's own sides, as the driver sees them. The car is drawn from above
// with the front at the top, so its left side is on the left of the drawing in both languages.
export const ZONES = [
  "front_bumper", "bonnet", "windscreen", "roof", "left_front", "left_rear",
  "right_front", "right_rear", "rear_window", "boot", "rear_bumper",
] as const;
export type ZoneKey = (typeof ZONES)[number];

/** Where the mark and the name sit, in drawing units (360 by 720). */
export const SPOT: Record<ZoneKey, [number, number]> = {
  front_bumper: [180, 74],
  bonnet: [180, 152],
  windscreen: [180, 252],
  roof: [180, 386],
  left_front: [84, 212],
  left_rear: [82, 520],
  right_front: [276, 212],
  right_rear: [278, 520],
  rear_window: [180, 524],
  boot: [180, 602],
  rear_bumper: [180, 650],
};
export const THIN: ZoneKey[] = ["front_bumper", "left_front", "left_rear", "right_front", "right_rear", "rear_bumper"];
export const GLASS: ZoneKey[] = ["windscreen", "rear_window"];
/** Shown in the repair scene until the visitor marks something. */
export const EXAMPLE: ZoneKey[] = ["front_bumper", "bonnet", "right_front"];
