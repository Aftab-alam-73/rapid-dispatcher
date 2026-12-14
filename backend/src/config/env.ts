export const env = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl:
    process.env.DATABASE_URL ??
    "postgres://dispatch:dispatch@localhost:5433/rapiddispatch",
  sqs: {
    queueUrl:
      process.env.SQS_QUEUE_URL ??
      "http://localhost:9324/000000000000/booking-events",
    // The local queue is the default; set SQS_ENDPOINT="" to use real AWS.
    endpoint: process.env.SQS_ENDPOINT ?? "http://localhost:9324",
    region: process.env.AWS_REGION ?? "ap-south-1",
  },
};
