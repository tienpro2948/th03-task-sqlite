import * as SQLite from 'expo-sqlite';

export const MAX_TITLE_LENGTH = 200;

const DB_NAME = 'tasks.db';

let dbPromise = null;

// Mở CSDL một lần duy nhất và tạo bảng tasks nếu chưa có.
export async function initDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          completed INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );
      `);
      return db;
    })().catch((err) => {
      // Mở thất bại thì xóa cache để lần sau thử lại từ đầu.
      dbPromise = null;
      throw new Error('Không mở được CSDL SQLite: ' + (err && err.message ? err.message : err));
    });
  }
  return dbPromise;
}

// Kiểm tra tiêu đề trước khi ghi vào CSDL.
export function validateTitle(title) {
  const text = typeof title === 'string' ? title.trim() : '';
  if (!text) {
    throw new Error('Tên công việc không được để trống.');
  }
  if (text.length > MAX_TITLE_LENGTH) {
    throw new Error('Tên công việc tối đa ' + MAX_TITLE_LENGTH + ' ký tự.');
  }
  return text;
}

// SELECT: lấy danh sách công việc, có thể lọc theo từ khóa (tìm kiếm).
export async function loadTasks(keyword = '') {
  const db = await initDb();
  const kw = typeof keyword === 'string' ? keyword.trim() : '';

  try {
    if (!kw) {
      return await db.getAllAsync(
        'SELECT id, title, completed, created_at FROM tasks ORDER BY created_at DESC, id DESC'
      );
    }

    // Thoát ký tự đặc biệt của LIKE để từ khóa "%" hay "_" không khớp tất cả.
    const escaped = kw.replace(/[\\%_]/g, '\\$&');
    return await db.getAllAsync(
      "SELECT id, title, completed, created_at FROM tasks WHERE title LIKE ? ESCAPE '\\' ORDER BY created_at DESC, id DESC",
      ['%' + escaped + '%']
    );
  } catch (err) {
    throw new Error('Không đọc được danh sách công việc: ' + (err && err.message ? err.message : err));
  }
}

// INSERT: thêm một công việc mới, trả về id vừa tạo.
export async function insertTask(title) {
  const text = validateTitle(title);
  const db = await initDb();

  try {
    const result = await db.runAsync(
      'INSERT INTO tasks (title, completed, created_at) VALUES (?, ?, ?)',
      [text, 0, new Date().toISOString()]
    );
    return result.lastInsertRowId;
  } catch (err) {
    throw new Error('Không thêm được công việc: ' + (err && err.message ? err.message : err));
  }
}

// UPDATE: sửa tiêu đề và/hoặc trạng thái hoàn thành.
export async function updateTask(id, changes = {}) {
  if (id == null) {
    throw new Error('Thiếu mã công việc cần sửa.');
  }

  const fields = [];
  const params = [];

  if (changes.title !== undefined) {
    fields.push('title = ?');
    params.push(validateTitle(changes.title));
  }
  if (changes.completed !== undefined) {
    fields.push('completed = ?');
    params.push(changes.completed ? 1 : 0);
  }
  if (fields.length === 0) {
    return;
  }

  params.push(id);
  const db = await initDb();

  try {
    await db.runAsync('UPDATE tasks SET ' + fields.join(', ') + ' WHERE id = ?', params);
  } catch (err) {
    throw new Error('Không cập nhật được công việc: ' + (err && err.message ? err.message : err));
  }
}

// DELETE: xóa một công việc theo id.
export async function deleteTask(id) {
  if (id == null) {
    throw new Error('Thiếu mã công việc cần xóa.');
  }

  const db = await initDb();

  try {
    await db.runAsync('DELETE FROM tasks WHERE id = ?', [id]);
  } catch (err) {
    throw new Error('Không xóa được công việc: ' + (err && err.message ? err.message : err));
  }
}
