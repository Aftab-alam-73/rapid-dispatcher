import cors from "cors";
import express from "express";
import { errorHandler } from "./middlewares/errorHandler.middleware";
import { notFoundHandler } from "./middlewares/notFoundHandler.middleware";
import ambulanceRoutes from "./routes/ambulance.routes";
import bookingRoutes from "./routes/booking.routes";

export const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN ?? "*" }));
app.use(express.json({ limit: "10kb" }));

app.get("/health", (_req, res) => {
  res.json({ status: "OK" });
});

app.use("/api/ambulances", ambulanceRoutes);
app.use("/api/bookings", bookingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
