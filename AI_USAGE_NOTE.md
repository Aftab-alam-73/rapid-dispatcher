# AI Tools Usage Note

- **How AI was used:** Used AI coding assistants to scaffold initial TypeScript project configs, Tailwind CSS components for the dispatcher board, and Vitest test boilerplate.
- **Where I refined/corrected AI output:**
  - Redesigned event publishing from an in-memory emitter to a PostgreSQL **Transactional Outbox + ElasticMQ (AWS SQS)** worker architecture so events survive restarts and network blips.
  - Hardened concurrency safety by combining row-level `FOR UPDATE SKIP LOCKED` ambulance claiming with a PostgreSQL partial unique index (`one_active_booking_per_ambulance`) and adding 30-way parallel assignment integration tests.
  - Aligned frontend request/response contracts strictly with backend Zod schemas (e.g., Indian mobile phone validation `^(\+91)?[6-9]\d{9}$`, explicit target `status` payloads on `PATCH /api/bookings/:id/status`, and structured `error.details` rendering).
