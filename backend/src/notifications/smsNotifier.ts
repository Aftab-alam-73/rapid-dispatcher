import type { BookingEvent } from "../types/bookings.types";

export function buildSmsText(event: BookingEvent): string {
  switch (event.type) {
    case "booking.assigned":
      return (
        `Hi ${event.patientName}, ambulance ${event.vehicleNumber} has been assigned ` +
        `to booking #${event.bookingId}. ETA about ${event.etaMinutes} min.`
      );
    case "booking.completed":
      return (
        `Hi ${event.patientName}, your trip to ${event.destinationHospital} ` +
        `(booking #${event.bookingId}) is complete. Get well soon.`
      );
    default:
      throw new Error(`Unknown event type: ${String(event.type)}`);
  }
}

const maskPhone = (phone: string) => `******${phone.slice(-4)}`;

/** Stands in for an SMS provider by logging the message. */
export function createSmsHandler(log: (line: string) => void = console.log) {
  // Queues can deliver twice. This memory-only check is lost on restart.
  const sent = new Set<string>();

  return async (event: BookingEvent): Promise<void> => {
    if (sent.has(event.eventId)) return;
    log(`[SMS to ${maskPhone(event.phone)}] ${buildSmsText(event)}`);
    sent.add(event.eventId);
  };
}
