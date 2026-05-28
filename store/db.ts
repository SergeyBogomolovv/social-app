import * as SQLite from 'expo-sqlite';
import { File, Paths } from 'expo-file-system';

const db = SQLite.openDatabaseSync('pulse.db');

export interface Post {
  id: number;
  userName: string;
  userEmail: string;
  text: string;
  imageUri: string | null;
  likes: number;
  likedByMe: boolean;
  createdAt: number;
}

export async function initDb(): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_name TEXT NOT NULL,
      user_email TEXT NOT NULL,
      text TEXT NOT NULL,
      image_uri TEXT,
      likes INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS likes (
      post_id INTEGER NOT NULL,
      user_email TEXT NOT NULL,
      PRIMARY KEY (post_id, user_email)
    );
  `);
}

export async function createPost(
  userName: string,
  userEmail: string,
  text: string,
  sourceImageUri: string | null
): Promise<Post> {
  let imageUri: string | null = null;
  if (sourceImageUri) {
    const filename = `post_${Date.now()}.jpg`;
    const source = new File(sourceImageUri);
    const dest = new File(Paths.document, filename);
    await source.copy(dest, { overwrite: true });
    imageUri = dest.uri;
  }
  const now = Date.now();
  const result = await db.runAsync(
    'INSERT INTO posts (user_name, user_email, text, image_uri, likes, created_at) VALUES (?, ?, ?, ?, 0, ?)',
    [userName, userEmail, text, imageUri, now]
  );
  return { id: result.lastInsertRowId as number, userName, userEmail, text, imageUri, likes: 0, likedByMe: false, createdAt: now };
}

export async function getAllPosts(viewerEmail: string): Promise<Post[]> {
  const rows = await db.getAllAsync<any>('SELECT * FROM posts ORDER BY created_at DESC');
  return Promise.all(rows.map((r) => rowToPost(r, viewerEmail)));
}

export async function getPostsByUser(userEmail: string): Promise<Post[]> {
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM posts WHERE user_email = ? ORDER BY created_at DESC',
    [userEmail]
  );
  return Promise.all(rows.map((r) => rowToPost(r, userEmail)));
}

export async function searchPosts(query: string, viewerEmail: string): Promise<Post[]> {
  const rows = await db.getAllAsync<any>(
    'SELECT * FROM posts WHERE text LIKE ? OR user_name LIKE ? ORDER BY created_at DESC',
    [`%${query}%`, `%${query}%`]
  );
  return Promise.all(rows.map((r) => rowToPost(r, viewerEmail)));
}

export async function toggleLike(postId: number, userEmail: string): Promise<{ likes: number; liked: boolean }> {
  const existing = await db.getFirstAsync<{ post_id: number }>(
    'SELECT post_id FROM likes WHERE post_id = ? AND user_email = ?',
    [postId, userEmail]
  );
  if (existing) {
    await db.runAsync('DELETE FROM likes WHERE post_id = ? AND user_email = ?', [postId, userEmail]);
    await db.runAsync('UPDATE posts SET likes = MAX(0, likes - 1) WHERE id = ?', [postId]);
    const post = await db.getFirstAsync<{ likes: number }>('SELECT likes FROM posts WHERE id = ?', [postId]);
    return { likes: post?.likes ?? 0, liked: false };
  } else {
    await db.runAsync('INSERT INTO likes (post_id, user_email) VALUES (?, ?)', [postId, userEmail]);
    await db.runAsync('UPDATE posts SET likes = likes + 1 WHERE id = ?', [postId]);
    const post = await db.getFirstAsync<{ likes: number }>('SELECT likes FROM posts WHERE id = ?', [postId]);
    return { likes: post?.likes ?? 0, liked: true };
  }
}

async function rowToPost(row: any, viewerEmail: string): Promise<Post> {
  const likeRow = await db.getFirstAsync<{ post_id: number }>(
    'SELECT post_id FROM likes WHERE post_id = ? AND user_email = ?',
    [row.id, viewerEmail]
  );
  return {
    id: row.id,
    userName: row.user_name,
    userEmail: row.user_email,
    text: row.text,
    imageUri: row.image_uri,
    likes: row.likes,
    likedByMe: !!likeRow,
    createdAt: row.created_at,
  };
}

export function timeAgo(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return 'только что';
  if (diff < 3600) return `${Math.floor(diff / 60)} мин`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ч`;
  return `${Math.floor(diff / 86400)} д`;
}
