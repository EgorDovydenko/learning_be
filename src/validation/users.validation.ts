import z from "zod";

export const userIdParams = z.object({
  id: z.string().trim().min(1),
});

export const listUsersQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  page: z.coerce.number().int().min(1).default(1),
});

export const registerBody = z.object({
  email: z.email(),
  password: z.string().trim().min(6).max(20),
});

export const loginBody = z.object({
  email: z.email(),
  password: z.string().trim().min(1),
});

export const refreshBody = z.object({
  refreshToken: z.string().trim().min(20),
});

export type UserIdParamsType = z.infer<typeof userIdParams>;
export type ListUsersQueryType = z.infer<typeof listUsersQuery>;
export type CreateUserBodyType = z.infer<typeof registerBody>;
