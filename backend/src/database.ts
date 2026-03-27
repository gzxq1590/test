import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// データベースファイルはバックエンドルートに作成
const dbPath = path.resolve(__dirname, '../../reports.db');

export const db = new sqlite3.Database(dbPath, (err: Error | null) => {
  if (err) {
    console.error('データベース接続エラー:', err.message);
  } else {
    console.log('SQLite データベースに接続しました。');
  }
});

// テーブル初期化処理
export const initializeDB = () => {
  const query = `
    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      address TEXT NOT NULL,
      serial_number TEXT NOT NULL,
      status_adjustment BOOLEAN DEFAULT 0,
      status_replacement BOOLEAN DEFAULT 0,
      status_inspection BOOLEAN DEFAULT 0,
      status_other BOOLEAN DEFAULT 0,
      fault_code_exists BOOLEAN DEFAULT 0,
      fault_code_content TEXT,
      parts_number TEXT,
      parts_quantity INTEGER,
      work_hours INTEGER,
      work_minutes INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `;
  db.run(query, (err: Error | null) => {
    if (err) {
      console.error('テーブル作成に失敗しました:', err.message);
    } else {
      console.log('reports テーブルの準備が完了しました。');
    }
  });
};
