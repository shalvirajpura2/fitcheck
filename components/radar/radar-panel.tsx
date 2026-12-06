"use client";
// owner: feat/radar. STUB from step 2 — props are the contract.

export type RadarPanelProps = {
  outfitId: string;
  start?: string;
  end?: string;
  /** booking sheet uses this to disable confirm on a high-severity hit */
  onResult?: (r: { blocking: boolean }) => void;
};

export function RadarPanel(props: RadarPanelProps) {
  void props;
  return null;
}
