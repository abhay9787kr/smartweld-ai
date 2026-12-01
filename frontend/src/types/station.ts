export interface StationParameterSlot {
  id: string;
  label: string;
  unit: string;
  implementationState: 'not_implemented';
  note: string;
}

export type WorkstationStatusCode =
  | 'SERVER_DISCONNECTED'
  | 'NO_STATION_SELECTED'
  | 'NO_WELDER_SELECTED'
  | 'NO_JOB_SELECTED'
  | 'JOB_READY'
  | 'JOB_IN_PROGRESS'
  | 'JOB_COMPLETED';
