import { Router } from "express";
import * as usersController from "../controllers/users.controller";
import {
  validateBody,
  validateParams,
  validateQuery,
} from "../middlewares/validate.middleware";
import {
  listUsersQuery,
  registerBody,
  userIdParams,
} from "../validation/users.validation";

export const usersRouter = Router();

usersRouter.get(
  "/:id",
  validateParams(userIdParams),
  usersController.getUserById,
);

usersRouter.get(
  "/",
  validateQuery(listUsersQuery),
  usersController.getAllUsers,
);

usersRouter.post("/", validateBody(registerBody), usersController.createUser);

usersRouter.delete(
  "/:id",
  validateParams(userIdParams),
  usersController.removeUser,
);
