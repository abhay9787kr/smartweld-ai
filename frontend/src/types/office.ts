export type OfficeSectionId =
  | 'overview'
  | 'stations'
  | 'ships-joints'
  | 'welders'
  | 'machines'
  | 'wps'
  | 'ai-inspection'
  | 'traceability'
  | 'reports'
  | 'settings';

export interface OfficeNavItem {
  id: OfficeSectionId;
  label: string;
  path: string;
  description: string;
}
