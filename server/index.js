// index.js
require('dotenv').config();
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3000;

// 中间件
app.use(cors());                 // 允许跨域
app.use(express.json());         // 解析 JSON 请求体

// 从环境变量读取数据库连接
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// ========== 健康检查 ==========
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// ========== 打卡记录 (checkins) ==========
// 获取某一天的打卡记录
app.get('/api/checkins/:date', async (req, res) => {
  const { date } = req.params;
  try {
    const result = await pool.query('SELECT * FROM checkins WHERE date = $1', [date]);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// 保存或更新一条打卡记录 (UPSERT)
app.post('/api/checkins', async (req, res) => {
  const { date, task_id, data } = req.body;
  // 简单校验
  if (!date || !task_id || !data) {
    return res.status(400).json({ error: 'Missing required fields: date, task_id, data' });
  }
  try {
    await pool.query(
      `INSERT INTO checkins (date, task_id, data)
       VALUES ($1, $2, $3)
       ON CONFLICT (date, task_id)
       DO UPDATE SET data = $3`,
      [date, task_id, data]
    );
    res.status(201).json({ message: 'Check-in saved successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database insert failed' });
  }
});

// 删除某一天的某条打卡记录（可选）
app.delete('/api/checkins/:date/:task_id', async (req, res) => {
  const { date, task_id } = req.params;
  try {
    await pool.query('DELETE FROM checkins WHERE date = $1 AND task_id = $2', [date, task_id]);
    res.status(200).json({ message: 'Check-in deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database delete failed' });
  }
});

// ========== 月目标 (monthly_goals) ==========
// 获取所有月目标
app.get('/api/monthly-goals', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM monthly_goals ORDER BY year DESC, month DESC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// 保存或更新月目标
app.post('/api/monthly-goals', async (req, res) => {
  const { id, text, completed, year, month } = req.body;
  if (!id || !text || year == null || month == null) {
    return res.status(400).json({ error: 'Missing required fields: id, text, year, month' });
  }
  try {
    await pool.query(
      `INSERT INTO monthly_goals (id, text, completed, year, month)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id)
       DO UPDATE SET text = $2, completed = $3, year = $4, month = $5`,
      [id, text, completed || false, year, month]
    );
    res.status(201).json({ message: 'Monthly goal saved successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database insert failed' });
  }
});

// 删除月目标
app.delete('/api/monthly-goals/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM monthly_goals WHERE id = $1', [id]);
    res.status(200).json({ message: 'Monthly goal deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database delete failed' });
  }
});

// ========== 年目标 (annual_goals) ==========
// 获取所有年目标
app.get('/api/annual-goals', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM annual_goals ORDER BY year DESC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// 保存或更新年目标
app.post('/api/annual-goals', async (req, res) => {
  const { id, text, completed, year } = req.body;
  if (!id || !text || year == null) {
    return res.status(400).json({ error: 'Missing required fields: id, text, year' });
  }
  try {
    await pool.query(
      `INSERT INTO annual_goals (id, text, completed, year)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id)
       DO UPDATE SET text = $2, completed = $3, year = $4`,
      [id, text, completed || false, year]
    );
    res.status(201).json({ message: 'Annual goal saved successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database insert failed' });
  }
});

// 删除年目标
app.delete('/api/annual-goals/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM annual_goals WHERE id = $1', [id]);
    res.status(200).json({ message: 'Annual goal deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database delete failed' });
  }
});

// ========== 启动服务器 ==========
app.listen(port, () => {
  console.log(`🚀 Server is running on http://localhost:${port}`);
  console.log(`📡 Health check: http://localhost:${port}/api/health`);
});