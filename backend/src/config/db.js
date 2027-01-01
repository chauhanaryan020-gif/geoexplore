import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'geoexplore',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
 decimalNumbers: true,
  ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
});


export async function checkDatabaseHealth() {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
    return true;
  } finally {
    conn.release();
  }
}

export default pool;
