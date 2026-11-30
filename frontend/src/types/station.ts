export interface StationParameterSlot {
  id: string;
  label: string;
  unit: string;
  implementationState: 'not_implemented';
  note: string;
}

export interface StationJobIdentification {
  shipHullId: string;
  blockSection: string;
  jointId: string;
  welderId: string;
}
