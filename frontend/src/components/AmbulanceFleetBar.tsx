import React from "react";
import { Ambulance } from "../types/dispatch";

interface AmbulanceFleetBarProps {
  ambulances: Ambulance[];
}

export const AmbulanceFleetBar: React.FC<AmbulanceFleetBarProps> = ({
  ambulances,
}) => {
  const availableCount = ambulances.filter((a) => a.status === "available").length;
  const alsAvailable = ambulances.filter(
    (a) => a.status === "available" && a.type === "ALS"
  ).length;

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          Hyderabad Fleet Status
        </h2>
        <div className="flex gap-2.5 text-xs">
          <span className="rounded-full border border-emerald-800 bg-emerald-950 px-3 py-1 font-medium text-emerald-300">
            Available: {availableCount} / {ambulances.length}
          </span>
          <span className="rounded-full border border-rose-800 bg-rose-950 px-3 py-1 font-medium text-rose-300">
            ALS Free: {alsAvailable}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {ambulances.map((amb) => (
          <div
            key={amb.id}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/75 px-3 py-2 text-xs"
          >
            <div>
              <div className="font-mono font-semibold text-slate-100">
                {amb.vehicleNumber}
              </div>
              <div className="text-[11px] text-slate-400">
                <span
                  className={
                    amb.type === "ALS"
                      ? "font-semibold text-rose-300"
                      : "text-slate-300"
                  }
                >
                  {amb.type}
                </span>{" "}
                · {amb.location.latitude.toFixed(2)},{" "}
                {amb.location.longitude.toFixed(2)}
              </div>
            </div>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                amb.status === "available"
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-amber-500/15 text-amber-300"
              }`}
            >
              {amb.status}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
