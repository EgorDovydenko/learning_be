import { Request, Response } from "express";
import {
  CreateUserBodyType,
  ListUsersQueryType,
  UserIdParamsType,
} from "../validation/users.validation";
import * as userService from "../services/users.service";

export async function getAllUsers(_req: Request, res: Response): Promise<void> {
  const { limit, page } = res.locals.query as ListUsersQueryType;
  res.json(await userService.getAll(limit, page));
}

export async function getUserById(_req: Request, res: Response): Promise<void> {
  const { id } = res.locals.params as UserIdParamsType;
  res.json(await userService.getById(id));
}

export async function createUser(_req: Request, res: Response): Promise<void> {
  const { email, password } = res.locals.body as CreateUserBodyType;
  const user = await userService.create(email, password);
  res.status(201).json(user);
}

export async function removeUser(_req: Request, res: Response): Promise<void> {
  const { id } = res.locals.params as UserIdParamsType;

  await userService.remove(id);

  res.status(200).json({
    message: "Successful removed",
  });
}
