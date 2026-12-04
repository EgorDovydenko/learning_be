import { argon2id, hash } from "argon2";
import * as userModel from "../models/users.model";
import { AppError } from "../errors";
import type {
  UserModel,
  UsersPaginatedModel,
  UserWithoutPasswordHashModel,
} from "../models/users.model";

export async function create(
  email: string,
  password: string,
): Promise<UserWithoutPasswordHashModel> {
  const existedUser = await userModel.findByEmail(email);

  if (existedUser)
    throw new AppError("conflict", "User with this email already exists");

  const passwordHash = await hash(password, { type: argon2id });

  const userData: UserModel = {
    id: crypto.randomUUID(),
    email: email,
    passwordHash: passwordHash,
  };

  const user = await userModel.create(userData);

  return {
    id: user.id,
    email: user.email,
  };
}

export async function getAll(
  limit: number,
  page: number,
): Promise<UsersPaginatedModel> {
  return await userModel.findAll(limit, page);
}

export async function getById(id: string): Promise<UserModel> {
  const user = await userModel.findById(id);

  if (!user) throw new AppError("not_found", "User not found");

  return user;
}

export async function remove(id: string): Promise<void> {
  await userModel.remove(id);
}
