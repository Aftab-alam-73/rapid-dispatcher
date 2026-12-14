import type { Pool } from "pg";
import type { AmbulanceType } from "../types/ambulance.types";

// Made-up fleet spread around Hyderabad.
export const SEED_AMBULANCES: [string, AmbulanceType, number, number][] = [
  ["TS09AB1001", "ALS", 17.4399, 78.4983], // Secunderabad
  ["TS09AB1002", "BLS", 17.4156, 78.4347], // Banjara Hills
  ["TS09AB1003", "BLS", 17.4326, 78.4071], // Jubilee Hills
  ["TS09AB1004", "ALS", 17.4435, 78.3772], // HITEC City
  ["TS09AB1005", "BLS", 17.4401, 78.3489], // Gachibowli
  ["TS09AB1006", "BLS", 17.4948, 78.3996], // Kukatpally
  ["TS09AB1007", "ALS", 17.3688, 78.5247], // Dilsukhnagar
  ["TS09AB1008", "BLS", 17.3457, 78.5522], // LB Nagar
  ["TS09AB1009", "BLS", 17.3616, 78.4747], // Charminar
  ["TS09AB1010", "ALS", 17.395, 78.44], // Mehdipatnam
  ["TS09AB1011", "BLS", 17.4375, 78.4482], // Ameerpet
  ["TS09AB1012", "BLS", 17.4018, 78.5602], // Uppal
];

export async function seedAmbulances(pool: Pool): Promise<void> {
  for (const [vehicleNumber, type, latitude, longitude] of SEED_AMBULANCES) {
    await pool.query(
      `INSERT INTO ambulances (vehicle_number, type, latitude, longitude)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (vehicle_number) DO NOTHING`,
      [vehicleNumber, type, latitude, longitude],
    );
  }
}
