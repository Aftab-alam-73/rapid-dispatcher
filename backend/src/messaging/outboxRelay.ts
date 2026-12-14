import { DbClient } from "../db/dbClient";
import type { IOutboxRepository } from "../repositories/interfaces/outbox.repository.interface";
import type { EventPublisher } from "./queue";

/**
 * The service saves each event in the outbox table inside the same transaction
 * as the booking change. This relay then sends saved events to the queue.
 * If the queue is down, events simply wait in the table and are retried.
 */
export class OutboxRelay {
  private timer: NodeJS.Timeout | undefined;
  private stopped = false;

  constructor(
    private readonly outbox: IOutboxRepository,
    private readonly publisher: EventPublisher,
    private readonly intervalMs = 1000,
  ) {}

  /** Sends every waiting event. Returns how many were sent. */
  async publishPending(): Promise<number> {
    let sent = 0;
    while (await this.publishNext()) sent += 1;
    return sent;
  }

  start(): void {
    const tick = async () => {
      try {
        await this.publishPending();
      } catch (error) {
        console.error("Could not publish events, will retry", error);
      }
      if (!this.stopped) this.timer = setTimeout(tick, this.intervalMs);
    };
    void tick();
  }

  stop(): void {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  private publishNext(): Promise<boolean> {
    return DbClient.withTransaction(async (client) => {
      const next = await this.outbox.lockNextUnpublished(client);
      if (!next) return false;

      await this.publisher.publish(next.event);
      await this.outbox.markPublished(next.id, client);
      return true;
    });
  }
}
