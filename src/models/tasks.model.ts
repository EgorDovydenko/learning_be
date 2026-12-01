import { pool } from "../db/db";

export interface TaskModel {
  id: string;
  title: string;
  done: boolean;
  themes: {
    id: string;
    title: string;
  }[];
}

type TaskRow = Omit<TaskModel, "themes">;

async function findThemesByTaskIds(
  taskIds: string[],
): Promise<Map<string, TaskModel["themes"]>> {
  const themesByTaskId = new Map<string, TaskModel["themes"]>();

  if (taskIds.length === 0) return themesByTaskId;

  const { rows } = await pool.query<{
    task_id: string;
    id: string;
    title: string;
  }>(
    `SELECT tt.task_id, th.id, th.title
     FROM task_themes tt
     JOIN themes th ON th.id = tt.theme_id
     WHERE tt.task_id = ANY($1::uuid[])
     ORDER BY th.title`,
    [taskIds],
  );

  for (const row of rows) {
    const themes = themesByTaskId.get(row.task_id) ?? [];
    themes.push({ id: row.id, title: row.title });
    themesByTaskId.set(row.task_id, themes);
  }

  return themesByTaskId;
}

export interface TasksPaginatedModel {
  items: TaskModel[];
  total: number;
  page: number;
  totalPages: number;
}

export async function findAll(
  limit: number,
  page: number,
  done: boolean | undefined,
): Promise<TasksPaginatedModel> {
  const offset = (page - 1) * limit;

  const totalQuery =
    done === undefined
      ? await pool.query<{ total: number }>(
          "SELECT COUNT(*)::INT as total FROM tasks",
        )
      : await pool.query<{ total: number }>(
          "SELECT COUNT(*)::INT as total FROM tasks WHERE done = $1",
          [done],
        );

  const total = totalQuery.rows[0]?.total ?? 0;

  const { rows: paginatedTasks } =
    done === undefined
      ? await pool.query<TaskRow>(
          "SELECT id, title, done FROM tasks LIMIT $1 OFFSET $2",
          [limit, offset],
        )
      : await pool.query<TaskRow>(
          "SELECT id, title, done FROM tasks WHERE done = $3 LIMIT $1 OFFSET $2",
          [limit, offset, done],
        );

  const themesByTaskId = await findThemesByTaskIds(
    paginatedTasks.map((task) => task.id),
  );

  const items = paginatedTasks.map((task) => ({
    ...task,
    themes: themesByTaskId.get(task.id) ?? [],
  }));

  return {
    items,
    total: total,
    page: page,
    totalPages: Math.ceil(total / limit),
  };
}

export async function findById(id: string): Promise<TaskModel | null> {
  const { rows } = await pool.query<TaskModel>(
    "SELECT id, title, done FROM tasks WHERE id = $1",
    [id],
  );

  const themesByTaskId = await findThemesByTaskIds([id]);

  const item = rows[0]
    ? {
        ...rows[0],
        themes: themesByTaskId.get(id) ?? [],
      }
    : null;

  return item;
}

export async function create(
  task: TaskModel,
  themeIds: string[],
): Promise<TaskModel> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(
      "INSERT INTO tasks (id, title, done) VALUES ($1, $2, $3)",
      [task.id, task.title, task.done],
    );

    if (themeIds.length > 0) {
      await client.query(
        `INSERT INTO task_themes (task_id, theme_id)
         SELECT $1, theme_id FROM unnest($2::uuid[]) AS themes(theme_id)`,
        [task.id, themeIds],
      );
    }

    const themes =
      themeIds.length === 0
        ? []
        : (
            await client.query<TaskModel["themes"][number]>(
              `SELECT id, title FROM themes WHERE id = ANY($1::uuid[]) ORDER BY title`,
              [themeIds],
            )
          ).rows;

    await client.query("COMMIT");

    return {
      id: task.id,
      title: task.title,
      done: task.done,
      themes,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function update(
  task: TaskModel,
  themesIds: string[],
): Promise<TaskModel | null> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const { rows } = await client.query<TaskModel>(
      "UPDATE tasks SET title = $2, done = $3 WHERE id = $1 RETURNING id, title, done",
      [task.id, task.title, task.done],
    );

    if (themesIds.length > 0) {
      await client.query("DELETE from task_themes WHERE task_id = $1", [
        task.id,
      ]);

      await client.query(
        `INSERT INTO task_themes (task_id, theme_id)
         SELECT $1, theme_id FROM unnest($2::uuid[]) AS themes(theme_id)`,
        [task.id, themesIds],
      );
    }

    const themes =
      themesIds.length === 0
        ? []
        : (
            await client.query<TaskModel["themes"][number]>(
              `SELECT id, title FROM themes WHERE id = ANY($1::uuid[]) ORDER BY title`,
              [themesIds],
            )
          ).rows;

    await client.query("COMMIT");

    return {
      ...rows[0],
      themes,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function remove(id: string): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM tasks WHERE id = $1", [id]);
    await client.query("DELETE FROM task_themes WHERE task_id = $1", [id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
