import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { apiAuthedRateLimit } from "../middleware/rateLimit.js";
import { authRouter } from "./v1/auth.js";
import { brandKitRouter } from "./v1/brand-kit.js";
import { uploadsRouter } from "./v1/uploads.js";
import { videosRouter } from "./v1/videos.js";
import { projectsRouter } from "./v1/projects.js";
import { jobsRouter } from "./v1/jobs.js";

export const v1Router = Router();

v1Router.use(authRouter);

v1Router.use(requireAuth);
v1Router.use(apiAuthedRateLimit);

v1Router.use(brandKitRouter);
v1Router.use(uploadsRouter);
v1Router.use(videosRouter);
v1Router.use(projectsRouter);
v1Router.use(jobsRouter);
