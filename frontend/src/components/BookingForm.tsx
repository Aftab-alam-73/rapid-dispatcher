import React, { useState } from "react";
import { NewBookingPayload, Priority } from "../types/dispatch";

interface BookingFormProps {
  onCreate: (payload: NewBookingPayload) => Promise<void>;
  submitting: boolean;
}

const HYDERABAD_PRESETS = [
  { label: "Banjara Hills", lat: 17.4156, lng: 78.4347 },
  { label: "HITEC City", lat: 17.4435, lng: 78.3772 },
  { label: "Secunderabad", lat: 17.4399, lng: 78.4983 },
  { label: "Charminar", lat: 17.3616, lng: 78.4747 },
];

const HOSPITAL_PRESETS = [
  "Apollo Hospitals, Jubilee Hills",
  "Yashoda Hospitals, Secunderabad",
  "KIMS Hospital, Begumpet",
  "Care Hospitals, Banjara Hills",
];

const INDIAN_MOBILE_REGEX = /^(\+91)?[6-9]\d{9}$/;

export const BookingForm: React.FC<BookingFormProps> = ({
  onCreate,
  submitting,
}) => {
  const [patientName, setPatientName] = useState("");
  const [phone, setPhone] = useState("");
  const [pickupLatitude, setPickupLatitude] = useState("17.4156");
  const [pickupLongitude, setPickupLongitude] = useState("78.4347");
  const [destinationHospital, setDestinationHospital] = useState(
    HOSPITAL_PRESETS[0]!
  );
  const [priority, setPriority] = useState<Priority>("critical");
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const trimmedName = patientName.trim();
    const cleanedPhone = phone.trim().replace(/\s+/g, "");
    const trimmedHospital = destinationHospital.trim();
    const lat = Number(pickupLatitude);
    const lng = Number(pickupLongitude);

    if (!trimmedName) {
      setLocalError("Patient name is required.");
      return;
    }
    if (!INDIAN_MOBILE_REGEX.test(cleanedPhone)) {
      setLocalError(
        "Phone must be a valid 10-digit Indian mobile number (optionally starting with +91)."
      );
      return;
    }
    if (Number.isNaN(lat) || lat < -90 || lat > 90) {
      setLocalError("Pickup latitude must be between -90 and 90.");
      return;
    }
    if (Number.isNaN(lng) || lng < -180 || lng > 180) {
      setLocalError("Pickup longitude must be between -180 and 180.");
      return;
    }
    if (!trimmedHospital) {
      setLocalError("Destination hospital is required.");
      return;
    }

    try {
      await onCreate({
        patientName: trimmedName,
        phone: cleanedPhone,
        pickup: {
          latitude: lat,
          longitude: lng,
        },
        destinationHospital: trimmedHospital,
        priority,
      });
      setPatientName("");
      setPhone("");
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : "Failed to create booking");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-white">New Emergency Booking</h2>
        <div className="flex flex-wrap gap-1">
          {HYDERABAD_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setPickupLatitude(String(p.lat));
                setPickupLongitude(String(p.lng));
              }}
              className="rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-700"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {localError && (
        <div className="rounded-lg border border-red-800 bg-red-950/75 px-3 py-2 text-xs text-red-200">
          {localError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs text-slate-400">Patient Name</label>
          <input
            type="text"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            placeholder="e.g. Kavitha Reddy"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">
            Mobile Number (+91 / 10 digits)
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+919849012345"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Pickup Latitude</label>
          <input
            type="text"
            value={pickupLatitude}
            onChange={(e) => setPickupLatitude(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-400">Pickup Longitude</label>
          <input
            type="text"
            value={pickupLongitude}
            onChange={(e) => setPickupLongitude(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white focus:border-rose-500 focus:outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-slate-400">
            Destination Hospital
          </label>
          <input
            type="text"
            list="hyderabad-hospitals"
            value={destinationHospital}
            onChange={(e) => setDestinationHospital(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
          />
          <datalist id="hyderabad-hospitals">
            {HOSPITAL_PRESETS.map((h) => (
              <option key={h} value={h} />
            ))}
          </datalist>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs text-slate-400">Priority</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
          >
            <option value="critical">Critical (ALS preferred when available)</option>
            <option value="urgent">Urgent (Nearest available)</option>
            <option value="normal">Normal (Nearest available)</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
      >
        {submitting ? "Creating Booking..." : "Create Dispatch Booking"}
      </button>
    </form>
  );
};
