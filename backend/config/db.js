const pg = require('pg');

// Hỗ trợ kết nối cơ sở dữ liệu qua biến môi trường DATABASE_URL hoặc chạy cục bộ (fallback)
const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:123456@localhost:5432/yte';

const pool = new pg.Pool({
    connectionString: connectionString,
    // Bật SSL khi chạy trên môi trường Cloud (ví dụ Render/Neon yêu cầu SSL)
    ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

// Xuất mô-đun kết nối
module.exports = pool;