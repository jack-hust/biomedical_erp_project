const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');


const JWT_SECRET = 'HOSPITAL_BIOMEDICAL_ERP_SECRET_KEY_2026'; // Khóa bí mật mã hóa phiên

// API: ĐĂNG NHẬP HỆ THỐNG
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // 1. Kiểm tra tài khoản có tồn tại không
        const userRes = await pool.query('SELECT * FROM public.nguoi_dung WHERE ten_dang_nhap = $1', [username.trim()]);
        if (userRes.rows.length === 0) {
            return res.status(401).json({ error: "Tên đăng nhập hoặc mật khẩu không chính xác!" });
        }

        const user = userRes.rows[0];

        // 2. So sánh mật khẩu băm (Bcrypt)
        const checkPassword = await bcrypt.compare(password, user.mat_khau);
        if (!checkPassword) {
            return res.status(401).json({ error: "Tên đăng nhập hoặc mật khẩu không chính xác!" });
        }

        // 3. Khởi tạo mã Token JWT chứa thông tin quyền hạn (Hạn dùng 8 tiếng)
        const token = jwt.sign(
            { id: user.id, username: user.ten_dang_nhap, quyen: user.quyen_han },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        // 4. Trả về thành công cho Frontend lưu trữ
        res.status(200).json({
            message: "Đăng nhập thành công!",
            token: token,
            user: {
                ho_ten: user.ho_ten,
                chuc_vu: user.chuc_vu,
                quyen: user.quyen_han,
                ma_khoa: user.ma_khoa
            }
        });

    } catch (err) {
        console.error("Lỗi đăng nhập:", err);
        res.status(500).json({ error: "Lỗi máy chủ xử lý đăng nhập." });
    }
});

// ==========================================
// THƯ VIỆN ĐỆM (MIDDLEWARE) BẢO VỆ CÁC API KHÁC
// ==========================================
function kiem_tra_token(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Lấy chuỗi sau chữ 'Bearer '

    if (!token) return res.status(401).json({ error: "Bạn chưa đăng nhập hệ thống!" });

    jwt.verify(token, JWT_SECRET, (err, decodedUser) => {
        if (err) return res.status(403).json({ error: "Phiên làm việc hết hạn, vui lòng đăng nhập lại!" });
        req.user = decodedUser; // Đính dữ liệu user vào request
        next();
    });
}

// Middleware chặn quyền truy cập API
function chan_quyen_api(arrQuyenChoPhep) {
    return (req, res, next) => {
        if (!req.user || !arrQuyenChoPhep.includes(req.user.quyen)) {
            return res.status(403).json({ error: "Tài khoản của bạn không có thẩm quyền thực hiện thao tác này!" });
        }
        next();
    };
}

router.get('/setup-account', async (req, res) => {
    try {
        // Tự động băm mật khẩu '123456' bằng môi trường gốc của máy bạn
        const hashPassword = await bcrypt.hash('123456', 10);

        // Làm sạch bảng người dùng trước khi tạo mới
        await pool.query('DELETE FROM public.nguoi_dung');

        // Bơm 2 tài khoản chuẩn vào Database với mật khẩu vừa băm
        await pool.query(`
            INSERT INTO public.nguoi_dung (ten_dang_nhap, mat_khau, ho_ten, chuc_vu, quyen_han)
            VALUES 
            ('an.nguyen', $1, 'Nguyễn Văn An', 'Quản trị viên hệ thống', 'Admin'),
            ('binh.le', $1, 'Lê Hoàng Bình', 'Kỹ sư Thiết bị y tế', 'Engineer')
        `, [hashPassword]);

        res.send("<h2 style='color: green; font-family: sans-serif; text-align: center; margin-top: 50px;'>✅ TẠO TÀI KHOẢN THÀNH CÔNG!<br>Hãy quay lại trang đăng nhập và dùng pass: 123456</h2>");
    } catch (err) {
        console.error("Lỗi setup:", err);
        res.status(500).send("Lỗi: " + err.message);
    }
});

module.exports = { router, kiem_tra_token, chan_quyen_api };