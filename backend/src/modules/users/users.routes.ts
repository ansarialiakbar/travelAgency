import { Router } from "express";
import { validateRequest } from "../../middleware/validate.middleware";
import { uuidParamSchema } from "../../utils/schemas";
import {
  createTeamUserHandler,
  listTeamUsersHandler,
  updateTeamUserHandler,
} from "./users.controller";
import {
  createTeamUserBodySchema,
  updateTeamUserBodySchema,
} from "./users.schema";

export const adminUsersRouter = Router();

adminUsersRouter.get("/", listTeamUsersHandler);
adminUsersRouter.post(
  "/",
  validateRequest({ body: createTeamUserBodySchema }),
  createTeamUserHandler
);
adminUsersRouter.patch(
  "/:id",
  validateRequest({
    params: uuidParamSchema,
    body: updateTeamUserBodySchema,
  }),
  updateTeamUserHandler
);
