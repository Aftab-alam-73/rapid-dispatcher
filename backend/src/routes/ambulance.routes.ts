import { Router } from "express";
import ambulanceController from "../DIs/ambulance.di";

const ambulanceRouter = Router();

ambulanceRouter.get("/", ambulanceController.list);

export default ambulanceRouter;
