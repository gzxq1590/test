import express, { type Request, type Response } from 'express';
import cors from 'cors';
import type { RunResult } from 'sqlite3';
import { db, initializeDB } from './database.js';

const app = express();
const PORT = process.env.PORT || 3001;

// CORSとJSONパースのミドルウェア
app.use(cors());
app.use(express.json());

// データベースの初期化
initializeDB();

// 新規報告書の作成 (POST /api/reports)
app.post('/api/reports', (req: Request, res: Response) => {
  const {
    customer_name,
    address,
    serial_number,
    status_adjustment,
    status_replacement,
    status_inspection,
    status_other,
    fault_code_exists,
    fault_code_content,
    parts_number,
    parts_quantity,
    work_hours,
    work_minutes,
  } = req.body;

  const query = `
    INSERT INTO reports (
      customer_name, address, serial_number,
      status_adjustment, status_replacement, status_inspection, status_other,
      fault_code_exists, fault_code_content, parts_number, parts_quantity,
      work_hours, work_minutes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  // params の組立 (booleanを 1 / 0 に変換)
  const params = [
    customer_name, address, serial_number,
    status_adjustment ? 1 : 0, status_replacement ? 1 : 0, status_inspection ? 1 : 0, status_other ? 1 : 0,
    fault_code_exists ? 1 : 0, fault_code_content || null, parts_number || null, parts_quantity || null,
    work_hours || 0, work_minutes || 0
  ];

  db.run(query, params, function (this: RunResult, err: Error | null) {
    if (err) {
      console.error('データ保存エラー:', err.message);
      return res.status(500).json({ error: 'データの保存に失敗しました' });
    }
    res.status(201).json({ message: '作業報告書を保存しました', id: this.lastID });
  });
});

// 報告書の一覧取得 (GET /api/reports)
app.get('/api/reports', (req: Request, res: Response) => {
  const query = 'SELECT * FROM reports ORDER BY created_at DESC';
  db.all(query, [], (err: Error | null, rows: any[]) => {
    if (err) {
      console.error('データ取得エラー:', err.message);
      return res.status(500).json({ error: 'データの取得に失敗しました' });
    }
    // boolean を true/false に戻してフロントに返す
    const formattedRows = rows.map((row: any) => ({
      ...row,
      status_adjustment: !!row.status_adjustment,
      status_replacement: !!row.status_replacement,
      status_inspection: !!row.status_inspection,
      status_other: !!row.status_other,
      fault_code_exists: !!row.fault_code_exists,
    }));
    res.status(200).json(formattedRows);
  });
});

// 報告書の更新 (PUT /api/reports/:id)
app.put('/api/reports/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const {
    customer_name,
    address,
    serial_number,
    status_adjustment,
    status_replacement,
    status_inspection,
    status_other,
    fault_code_exists,
    fault_code_content,
    parts_number,
    parts_quantity,
    work_hours,
    work_minutes,
  } = req.body;

  const query = `
    UPDATE reports SET
      customer_name = ?, address = ?, serial_number = ?,
      status_adjustment = ?, status_replacement = ?, status_inspection = ?, status_other = ?,
      fault_code_exists = ?, fault_code_content = ?, parts_number = ?, parts_quantity = ?,
      work_hours = ?, work_minutes = ?
    WHERE id = ?
  `;

  const params = [
    customer_name, address, serial_number,
    status_adjustment ? 1 : 0, status_replacement ? 1 : 0, status_inspection ? 1 : 0, status_other ? 1 : 0,
    fault_code_exists ? 1 : 0, fault_code_content || null, parts_number || null, parts_quantity || null,
    work_hours || 0, work_minutes || 0,
    id
  ];

  db.run(query, params, function (this: RunResult, err: Error | null) {
    if (err) {
      console.error('データ更新エラー:', err.message);
      return res.status(500).json({ error: 'データの更新に失敗しました' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: '指定されたIDの報告書が見つかりませんでした' });
    }
    res.status(200).json({ message: '作業報告書を更新しました' });
  });
});

// 報告書の削除 (DELETE /api/reports/:id)
app.delete('/api/reports/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const query = 'DELETE FROM reports WHERE id = ?';

  db.run(query, [id], function (this: RunResult, err: Error | null) {
    if (err) {
      console.error('データ削除エラー:', err.message);
      return res.status(500).json({ error: 'データの削除に失敗しました' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: '指定されたIDの報告書が見つかりませんでした' });
    }
    res.status(200).json({ message: '作業報告書を削除しました' });
  });
});


app.listen(PORT, () => {
  console.log(`サーバーがポート ${PORT} で起動しました`);
});
