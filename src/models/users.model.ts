import { pool } from "../db/db";

export interface UserModel {
  id: string;
  email: string;
  passwordHash: string;
}

export interface UsersPaginatedModel {
  items: UserModel[];
  total: number;
  page: number;
  totalPages: number;
}

export type UserWithoutPasswordHashModel = Omit<UserModel, "passwordHash">;

export async function create(
  user: UserModel,
): Promise<UserWithoutPasswordHashModel> {
  await pool.query<UserModel>(
    "INSERT INTO users (id, email, password_hash) VALUES ($1, $2, $3)",
    [user.id, user.email, user.passwordHash],
  );

  return {
    id: user.id,
    email: user.email,
  };
}

export async function findAll(
  limit: number,
  page: number,
): Promise<UsersPaginatedModel> {
  const offset = (page - 1) * limit;

  const totalQuery = await pool.query<{ total: number }>(
    "SELECT COUNT(*)::INT AS total FROM users",
  );
  const total = totalQuery.rows[0]?.total ?? 0;

  const { rows: paginatedUsers } = await pool.query<UserModel>(
    "SELECT id, email FROM users LIMIT $1 OFFSET $2",
    [limit, offset],
  );

  return {
    items: paginatedUsers,
    total: total,
    page: page,
    totalPages: Math.ceil(total / limit),
  };
}

export async function findByEmail(email: string): Promise<UserModel | null> {
  const { rows } = await pool.query<UserModel>(
    "SELECT id, email FROM users WHERE email = $1",
    [email],
  );

  return rows[0] ?? null;
}

export async function findById(id: string): Promise<UserModel | null> {
  const { rows } = await pool.query<UserModel>(
    "SELECT id, email FROM users WHERE id = $1",
    [id],
  );

  return rows[0] ?? null;
}

export async function remove(id: string): Promise<void> {
  await pool.query("DELETE FROM users WHERE id = $1", [id]);
}
