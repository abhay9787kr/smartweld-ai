import { requestJson } from './apiClient';
import type {
  JointCreate,
  JointStatus,
  JointUpdate,
  MachineCreate,
  MachineUpdate,
  PaginatedResponse,
  Ship,
  ShipCreate,
  ShipStatus,
  ShipUpdate,
  StationCreate,
  StationUpdate,
  WeldJoint,
  Welder,
  WelderCreate,
  WelderUpdate,
  WeldingMachine,
  WeldingStation,
  WPS,
  WPSCreate,
  WPSUpdate,
} from '../types/registry';

function buildQuery(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const encoded = search.toString();
  return encoded ? `?${encoded}` : '';
}

export interface PaginationQuery {
  limit?: number;
  offset?: number;
}

// Ships
export async function listShips(
  query?: PaginationQuery & { status?: ShipStatus },
): Promise<PaginatedResponse<Ship>> {
  const qs = buildQuery({
    limit: query?.limit ?? 20,
    offset: query?.offset ?? 0,
    status: query?.status,
  });
  const { data } = await requestJson<PaginatedResponse<Ship>>(`/api/v1/ships${qs}`);
  return data;
}

export async function getShip(shipId: string): Promise<Ship> {
  const { data } = await requestJson<Ship>(`/api/v1/ships/${shipId}`);
  return data;
}

export async function createShip(payload: ShipCreate): Promise<Ship> {
  const { data } = await requestJson<Ship>('/api/v1/ships', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function updateShip(shipId: string, payload: ShipUpdate): Promise<Ship> {
  const { data } = await requestJson<Ship>(`/api/v1/ships/${shipId}`, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

// Welding Stations
export async function listStations(
  query?: PaginationQuery & { is_enabled?: boolean },
): Promise<PaginatedResponse<WeldingStation>> {
  const qs = buildQuery({
    limit: query?.limit ?? 20,
    offset: query?.offset ?? 0,
    is_enabled: query?.is_enabled,
  });
  const { data } = await requestJson<PaginatedResponse<WeldingStation>>(
    `/api/v1/stations${qs}`,
  );
  return data;
}

export async function createStation(payload: StationCreate): Promise<WeldingStation> {
  const { data } = await requestJson<WeldingStation>('/api/v1/stations', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function updateStation(
  stationId: string,
  payload: StationUpdate,
): Promise<WeldingStation> {
  const { data } = await requestJson<WeldingStation>(`/api/v1/stations/${stationId}`, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

// Welders
export async function listWelders(
  query?: PaginationQuery & { is_active?: boolean },
): Promise<PaginatedResponse<Welder>> {
  const qs = buildQuery({
    limit: query?.limit ?? 20,
    offset: query?.offset ?? 0,
    is_active: query?.is_active,
  });
  const { data } = await requestJson<PaginatedResponse<Welder>>(`/api/v1/welders${qs}`);
  return data;
}

export async function createWelder(payload: WelderCreate): Promise<Welder> {
  const { data } = await requestJson<Welder>('/api/v1/welders', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function updateWelder(
  welderId: string,
  payload: WelderUpdate,
): Promise<Welder> {
  const { data } = await requestJson<Welder>(`/api/v1/welders/${welderId}`, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

// Welding Machines
export async function listMachines(
  query?: PaginationQuery & { is_active?: boolean },
): Promise<PaginatedResponse<WeldingMachine>> {
  const qs = buildQuery({
    limit: query?.limit ?? 20,
    offset: query?.offset ?? 0,
    is_active: query?.is_active,
  });
  const { data } = await requestJson<PaginatedResponse<WeldingMachine>>(
    `/api/v1/machines${qs}`,
  );
  return data;
}

export async function createMachine(payload: MachineCreate): Promise<WeldingMachine> {
  const { data } = await requestJson<WeldingMachine>('/api/v1/machines', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function updateMachine(
  machineId: string,
  payload: MachineUpdate,
): Promise<WeldingMachine> {
  const { data } = await requestJson<WeldingMachine>(`/api/v1/machines/${machineId}`, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

// WPS
export async function listWps(
  query?: PaginationQuery & { is_approved?: boolean; is_active?: boolean },
): Promise<PaginatedResponse<WPS>> {
  const qs = buildQuery({
    limit: query?.limit ?? 20,
    offset: query?.offset ?? 0,
    is_approved: query?.is_approved,
    is_active: query?.is_active,
  });
  const { data } = await requestJson<PaginatedResponse<WPS>>(`/api/v1/wps${qs}`);
  return data;
}

export async function getWps(wpsId: string): Promise<WPS> {
  const { data } = await requestJson<WPS>(`/api/v1/wps/${wpsId}`);
  return data;
}

export async function createWps(payload: WPSCreate): Promise<WPS> {
  const { data } = await requestJson<WPS>('/api/v1/wps', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function updateWps(wpsId: string, payload: WPSUpdate): Promise<WPS> {
  const { data } = await requestJson<WPS>(`/api/v1/wps/${wpsId}`, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

// Weld Joints
export async function listJoints(
  query?: PaginationQuery & { ship_id?: string; status?: JointStatus },
): Promise<PaginatedResponse<WeldJoint>> {
  const qs = buildQuery({
    limit: query?.limit ?? 20,
    offset: query?.offset ?? 0,
    ship_id: query?.ship_id,
    status: query?.status,
  });
  const { data } = await requestJson<PaginatedResponse<WeldJoint>>(
    `/api/v1/joints${qs}`,
  );
  return data;
}

export async function getJoint(jointId: string): Promise<WeldJoint> {
  const { data } = await requestJson<WeldJoint>(`/api/v1/joints/${jointId}`);
  return data;
}

export async function createJoint(payload: JointCreate): Promise<WeldJoint> {
  const { data } = await requestJson<WeldJoint>('/api/v1/joints', {
    method: 'POST',
    body: payload,
  });
  return data;
}

export async function updateJoint(
  jointId: string,
  payload: JointUpdate,
): Promise<WeldJoint> {
  const { data } = await requestJson<WeldJoint>(`/api/v1/joints/${jointId}`, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}
