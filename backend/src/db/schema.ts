export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS ambulances (
  id              SERIAL PRIMARY KEY,
  vehicle_number  TEXT NOT NULL UNIQUE,
  type            TEXT NOT NULL CHECK (type IN ('BLS', 'ALS')),
  latitude        DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude       DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  status          TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'busy'))
);

CREATE TABLE IF NOT EXISTS bookings (
  id                    SERIAL PRIMARY KEY,
  patient_name          TEXT NOT NULL,
  phone                 TEXT NOT NULL,
  pickup_latitude       DOUBLE PRECISION NOT NULL CHECK (pickup_latitude BETWEEN -90 AND 90),
  pickup_longitude      DOUBLE PRECISION NOT NULL CHECK (pickup_longitude BETWEEN -180 AND 180),
  destination_hospital  TEXT NOT NULL,
  priority              TEXT NOT NULL CHECK (priority IN ('critical', 'urgent', 'normal')),
  status                TEXT NOT NULL DEFAULT 'requested' CHECK (status IN
    ('requested', 'assigned', 'en_route', 'at_pickup', 'to_hospital', 'completed', 'cancelled')),
  ambulance_id          INTEGER REFERENCES ambulances (id),
  eta_minutes           INTEGER,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Last line of defence: the database itself refuses two active bookings on one ambulance.
CREATE UNIQUE INDEX IF NOT EXISTS one_active_booking_per_ambulance
  ON bookings (ambulance_id)
  WHERE status IN ('assigned', 'en_route', 'at_pickup', 'to_hospital');

CREATE INDEX IF NOT EXISTS bookings_status_priority ON bookings (status, priority);

CREATE TABLE IF NOT EXISTS booking_status_history (
  id          SERIAL PRIMARY KEY,
  booking_id  INTEGER NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  status      TEXT NOT NULL,
  changed_at  TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX IF NOT EXISTS booking_status_history_booking ON booking_status_history (booking_id);

-- Transactional outbox: events are saved with the state change and published afterwards.
CREATE TABLE IF NOT EXISTS outbox_events (
  id            SERIAL PRIMARY KEY,
  payload       JSONB NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS outbox_events_unpublished ON outbox_events (id) WHERE published_at IS NULL;
`;
