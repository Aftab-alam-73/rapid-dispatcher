import { AMBULANCE_TYPES } from "../utils/constants";

export interface AmbulanceRow {
  id: number;
  vehicle_number: string;
  type: AmbulanceType;
  latitude: number;
  longitude: number;
  status: AmbulanceStatus;
}

export interface Ambulance {
  id: number;
  vehicleNumber: string;
  type: AmbulanceType;
  location: Location;
  status: AmbulanceStatus;
}
export interface Location {
  latitude: number;
  longitude: number;
}
export type AmbulanceStatus = "available" | "busy";

export type AmbulanceType = (typeof AMBULANCE_TYPES)[number];
