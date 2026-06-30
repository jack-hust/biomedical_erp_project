const express = require('express');
const router = express.Router();
const pool = require('../config/db'); // Kết nối cơ sở dữ liệu dùng chung

// ===================================================================================
// 1. API LẤY DANH SÁCH (Đã nối lại bảng lo_vat_tu để hiển thị số LOT và Tồn kho lô)
// ===================================================================================
router.get('/danh-sach', async (req, res) => {
    try {
        // 1. Tiếp nhận thêm tham số page và limit từ Frontend truyền lên
        const { nhom, hang, search, tuNgay, denNgay, page = 1, limit = 10 } = req.query;

        const page_num = parseInt(page);
        const limit_num = parseInt(limit);
        const offset = (page_num - 1) * limit_num;

        let base_where = ' WHERE 1=1';
        const query_params = [];

        if (nhom && nhom !== 'all') {
            query_params.push(nhom);
            base_where += ` AND v.nhom_vat_tu = $${query_params.length}`;
        }
        if (hang && hang !== 'all') {
            query_params.push(hang);
            base_where += ` AND v.hang_san_xuat = $${query_params.length}`;
        }
        if (search) {
            query_params.push(`%${search.toLowerCase()}%`);
            base_where += ` AND (lower(v.ma_vat_tu) LIKE $${query_params.length} OR lower(v.ten_vat_tu) LIKE $${query_params.length})`;
        }

        // 2. Lệnh tính toán tổng số dòng để Frontend biết có bao nhiêu trang
        const count_query = `
            SELECT COUNT(*) as total
            FROM public.vat_tu v
            LEFT JOIN public.lo_vat_tu l ON v.ma_vat_tu = l.ma_vat_tu AND l.so_luong_con > 0
            ${base_where}
        `;
        const count_result = await pool.query(count_query, query_params);
        const total_records = parseInt(count_result.rows[0].total);
        const total_pages = Math.ceil(total_records / limit_num);

        // 3. Đính LIMIT và OFFSET vào câu lệnh SELECT dữ liệu
        let select_query = `
            SELECT v.id, v.ma_vat_tu, v.ten_vat_tu, v.nhom_vat_tu, v.don_vi_tinh, v.hang_san_xuat,
                   v.gia_nhap, v.so_luong_ton as tong_ton_kho, v.muc_toi_thieu, v.ma_rfid_chip,
                   v.ma_kho, v.nha_cung_cap,
                   COALESCE(l.so_luong_con, 0) as ton_kho_lo,
                   l.id as id_lo, l.so_lot as so_lo_san_xuat, l.han_su_dung, l.ngay_nhap_kho
            FROM public.vat_tu v
            LEFT JOIN public.lo_vat_tu l ON v.ma_vat_tu = l.ma_vat_tu AND l.so_luong_con > 0
            ${base_where}
            ORDER BY v.id DESC, l.han_su_dung ASC
            LIMIT $${query_params.length + 1} OFFSET $${query_params.length + 2}
        `;

        query_params.push(limit_num, offset);
        const result = await pool.query(select_query, query_params);

        // 4. Trả về cấu trúc gói tin phân trang chuẩn quy hoạch
        res.status(200).json({
            data: result.rows,
            pagination: {
                totalRecords: total_records,
                totalPages: total_pages,
                currentPage: page_num,
                limit: limit_num
            }
        });
    } catch (err) {
        res.status(500).json({ error: "Lỗi kết nối CSDL phân trang: " + err.message });
    }
});

// 2. API: Lấy chi tiết thông tin hồ sơ một mã vật tư
router.get('/chi-tiet/:id', async (req, res) => {
    try {
        const query = `
            SELECT v.*, l.so_lot as so_lo_san_xuat, l.han_su_dung
            FROM public.vat_tu v
            LEFT JOIN public.lo_vat_tu l ON v.ma_vat_tu = l.ma_vat_tu
            WHERE v.id = $1
            ORDER BY l.han_su_dung ASC LIMIT 1
        `;
        const result = await pool.query(query, [req.params.id]);
        if (result.rows.length === 0) return res.status(404).send('Không tìm thấy');
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).send('Lỗi truy vấn chi tiết');
    }
});

// 3. API: Thêm mới vật tư tiêu hao vào kho SQL
router.post('/them', async (req, res) => {
    try {
        const { ma_vat_tu, ten_vat_tu, nhom_vat_tu, don_vi_tinh, hang_san_xuat, gia_nhap, so_luong_ton, muc_toi_thieu, ma_rfid_chip } = req.body;
        const check_trung = await pool.query('SELECT ma_vat_tu FROM public.vat_tu WHERE ma_vat_tu = $1', [ma_vat_tu]);
        if (check_trung.rows.length > 0) return res.status(400).send('Trùng mã vật tư.');

        await pool.query(`INSERT INTO public.vat_tu (ma_vat_tu, ten_vat_tu, nhom_vat_tu, don_vi_tinh, hang_san_xuat, gia_nhap, so_luong_ton, muc_toi_thieu, ma_rfid_chip) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [ma_vat_tu, ten_vat_tu, nhom_vat_tu, don_vi_tinh, hang_san_xuat, gia_nhap, so_luong_ton, muc_toi_thieu, ma_rfid_chip]);
        res.status(201).send('Thêm thành công.');
    } catch (err) { res.status(500).send('Lỗi chèn mới.'); }
});

// 4. CẬP NHẬT (Đã loại bỏ cột LOT và HSD ra khỏi bảng vat_tu)
router.put('/sua/:id', async (req, res) => {
    const client = await pool.connect();
    try {
        const id = req.params.id;
        const {
            ten_vat_tu, nhom_vat_tu, don_vi_tinh, hang_san_xuat, gia_nhap,
            so_luong_ton, muc_toi_thieu, ma_rfid_chip, ma_kho, nha_cung_cap,
            so_lot, han_su_dung // Lấy thêm 2 biến này từ giao diện
        } = req.body;

        const safe_rfid = (ma_rfid_chip && ma_rfid_chip.trim() !== "") ? ma_rfid_chip.trim() : null;
        const safe_gia = (gia_nhap !== "" && gia_nhap !== null) ? gia_nhap : 0;
        const safe_ton = (so_luong_ton !== "" && so_luong_ton !== null) ? so_luong_ton : 0;
        const safe_min = (muc_toi_thieu !== "" && muc_toi_thieu !== null) ? muc_toi_thieu : 0;

        await client.query('BEGIN');

        // BƯỚC 1: Cập nhật thông tin gốc vào bảng vat_tu
        const updateVatTu = await client.query(`
            UPDATE public.vat_tu 
            SET ten_vat_tu = $1, nhom_vat_tu = $2, don_vi_tinh = $3, hang_san_xuat = $4, 
                gia_nhap = $5, so_luong_ton = $6, muc_toi_thieu = $7, ma_rfid_chip = $8,
                ma_kho = $9, nha_cung_cap = $10
            WHERE id = $11
            RETURNING ma_vat_tu
        `, [ten_vat_tu, nhom_vat_tu, don_vi_tinh, hang_san_xuat, safe_gia, safe_ton, safe_min, safe_rfid, ma_kho, nha_cung_cap, id]);

        if (updateVatTu.rows.length === 0) {
            throw new Error("Không tìm thấy mã vật tư để cập nhật.");
        }

        const ma_vt_hien_tai = updateVatTu.rows[0].ma_vat_tu;

        // BƯỚC 2: Kiểm tra và cập nhật bảng lo_vat_tu (Nếu form có gửi thông tin số LOT)
        if (so_lot && so_lot.trim() !== "") {
            const safe_hsd = (han_su_dung && han_su_dung.trim() !== "") ? han_su_dung : null;

            // Tìm xem lô này đã tồn tại chưa
            const checkLo = await client.query('SELECT id FROM public.lo_vat_tu WHERE ma_vat_tu = $1 AND so_lot = $2', [ma_vt_hien_tai, so_lot.trim()]);

            if (checkLo.rows.length > 0) {
                // Nếu lô đã tồn tại -> Cập nhật Hạn sử dụng và Nhà cung cấp
                await client.query(`
                    UPDATE public.lo_vat_tu 
                    SET han_su_dung = COALESCE($1, han_su_dung),
                        nha_cung_cap = COALESCE($2, nha_cung_cap)
                    WHERE id = $3
                `, [safe_hsd, nha_cung_cap, checkLo.rows[0].id]);
            } else {
                // Nếu là số LOT mới -> Tạo lô mới
                await client.query(`
                    INSERT INTO public.lo_vat_tu (ma_vat_tu, so_lot, han_su_dung, so_luong_nhap, so_luong_con, nha_cung_cap) 
                    VALUES ($1, $2, $3, $4, $4, $5)
                `, [ma_vt_hien_tai, so_lot.trim(), safe_hsd, safe_ton, nha_cung_cap]);
            }
        }

        await client.query('COMMIT');
        res.status(200).send('Cập nhật dữ liệu thành công.');
    } catch (err) {
        await client.query('ROLLBACK');
        console.error("Lỗi Sửa API Backend:", err.message);
        res.status(500).send('Lỗi máy chủ chỉnh sửa thông tin: ' + err.message);
    } finally {
        client.release();
    }
});

// 5. API: Xóa bỏ vật tư khỏi kho hàng
// CẬP NHẬT: API Hủy Lô (Chỉ đưa số lượng lô về 0 và đồng bộ tổng kho)
router.put('/huy-lo/:id_lo', async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Kiểm tra lô có tồn tại không và lấy số lượng đang còn
        const loInfo = await client.query('SELECT ma_vat_tu, so_luong_con FROM public.lo_vat_tu WHERE id = $1', [req.params.id_lo]);
        if (loInfo.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: "Không tìm thấy lô vật tư này!" });
        }

        const { ma_vat_tu, so_luong_con } = loInfo.rows[0];

        // 2. Set số lượng con của riêng lô này về 0
        await client.query('UPDATE public.lo_vat_tu SET so_luong_con = 0 WHERE id = $1', [req.params.id_lo]);

        // 3. Trừ số lượng đó khỏi tổng tồn kho của bảng vat_tu để 2 bảng khớp nhau
        await client.query('UPDATE public.vat_tu SET so_luong_ton = so_luong_ton - $1 WHERE ma_vat_tu = $2', [so_luong_con, ma_vat_tu]);

        await client.query('COMMIT');
        res.status(200).json({ message: "Hủy số lượng lô thành công!" });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: "Lỗi hệ thống khi hủy lô." });
    } finally {
        client.release();
    }
});

router.get('/danh-sach-khoa', async (req, res) => {
    const result = await pool.query('SELECT ma_khoa, ten_khoa FROM public.khoa_phong ORDER BY ten_khoa ASC');
    res.json(result.rows);
});

// =========================================================================
// API: TỔNG HỢP CHỈ SỐ KPI VẬT TƯ THỰC TẾ DỰA TRÊN NGÀY HỆ THỐNG
// =========================================================================
router.get('/thong-ke/kpi', async (req, res) => {
    try {
        const sql = `
            SELECT 
                (SELECT COUNT(id) FROM public.vat_tu) as tong_vat_tu,
                (SELECT COUNT(id) FROM public.vat_tu WHERE so_luong_ton <= muc_toi_thieu) as ton_kho_thap,
                (SELECT COALESCE(SUM(so_luong_ton * gia_nhap), 0) FROM public.vat_tu) as gia_tri_ton_kho,
                (SELECT COUNT(id) FROM public.lo_vat_tu WHERE han_su_dung < CURRENT_DATE AND so_luong_con > 0) as het_han,
                (SELECT COUNT(id) FROM public.lo_vat_tu WHERE han_su_dung >= CURRENT_DATE AND han_su_dung <= CURRENT_DATE + INTERVAL '30 days' AND so_luong_con > 0) as sap_het_han
        `;
        const result = await pool.query(sql);
        res.status(200).json(result.rows[0]);
    } catch (err) { res.status(500).send('Lỗi KPI'); }
});


// API: Lấy danh sách các hãng sản xuất duy nhất hiện có trong kho
router.get('/danh-sach-hang', async (req, res) => {
    const result = await pool.query(`SELECT DISTINCT hang_san_xuat FROM public.vat_tu WHERE hang_san_xuat IS NOT NULL AND hang_san_xuat <> '' ORDER BY hang_san_xuat ASC`);
    res.json(result.rows);
});

// API: Lấy danh sách các nhóm vật tư duy nhất thực tế hiện có trong kho
router.get('/danh-sach-nhom', async (req, res) => {
    const result = await pool.query(`SELECT DISTINCT nhom_vat_tu FROM public.vat_tu WHERE nhom_vat_tu IS NOT NULL ORDER BY nhom_vat_tu ASC`);
    res.json(result.rows);
});

// ===================================================================================
// 2. API NHẬP KHO (Đã sửa lỗi không lưu được ngày nhập vào cột "ngay_nhap_kho")
// ===================================================================================
router.post('/nhap-kho', async (req, res) => {
    const client = await pool.connect();
    try {
        const { ma_vat_tu, so_luong_nhap, so_lo_san_xuat, han_su_dung, gia_nhap, ma_kho, nha_cung_cap, ngay_nhap } = req.body;
        if (!ma_vat_tu || !so_luong_nhap) return res.status(400).json({ error: "Thiếu thông tin bắt buộc" });

        const f_so_lo = (so_lo_san_xuat && so_lo_san_xuat.trim() !== "") ? so_lo_san_xuat.trim() : `LOT-AUTO-${Date.now()}`;
        const f_han_dung = (han_su_dung && han_su_dung !== "") ? han_su_dung : null;

        // Fix: Bắt biến ngày nhập từ FE để lưu vào cột ngay_nhap_kho
        const f_ngay_nhap_kho = (ngay_nhap && ngay_nhap !== "") ? ngay_nhap : null;

        await client.query('BEGIN');

        await client.query(`
            UPDATE public.vat_tu SET so_luong_ton = so_luong_ton + $1, gia_nhap = COALESCE($2, gia_nhap), ma_kho = COALESCE($3, ma_kho), nha_cung_cap = COALESCE($4, nha_cung_cap)
            WHERE ma_vat_tu = $5`, [parseInt(so_luong_nhap), gia_nhap, ma_kho, nha_cung_cap, ma_vat_tu.trim()]
        );

        const check_lo = await client.query('SELECT id FROM public.lo_vat_tu WHERE ma_vat_tu = $1 AND so_lot = $2', [ma_vat_tu, f_so_lo]);
        if (check_lo.rows.length > 0) {
            // Cập nhật lô cũ: Ghi đè ngay_nhap_kho nếu có giá trị mới
            await client.query('UPDATE public.lo_vat_tu SET so_luong_nhap = so_luong_nhap + $1, so_luong_con = so_luong_con + $1, ngay_nhap_kho = COALESCE($2, ngay_nhap_kho) WHERE id = $3',
                [so_luong_nhap, f_ngay_nhap_kho, check_lo.rows[0].id]);
        } else {
            // Lô mới: Insert đầy đủ vào cột ngay_nhap_kho
            await client.query('INSERT INTO public.lo_vat_tu (ma_vat_tu, so_lot, han_su_dung, so_luong_nhap, so_luong_con, nha_cung_cap, ngay_nhap_kho) VALUES ($1, $2, $3, $4, $4, $5, $6)',
                [ma_vat_tu, f_so_lo, f_han_dung, so_luong_nhap, nha_cung_cap, f_ngay_nhap_kho]);
        }

        // Ghi Lịch sử nhập
        await client.query(`INSERT INTO public.lich_su_nhap (ma_vat_tu, so_luong_nhap, gia_nhap, so_lot, han_su_dung, ma_kho, nha_cung_cap, ngay_nhap) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
            [ma_vat_tu.trim(), parseInt(so_luong_nhap), gia_nhap, f_so_lo, f_han_dung, ma_kho, nha_cung_cap]);

        await client.query('COMMIT');
        res.status(200).json({ message: "Nhập kho và tạo Lô thành công!" });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally { client.release(); }
});

// Route lấy danh sách gợi ý cho các trường nhập liệu
router.get('/goi-y/:truong', async (req, res) => {
    const truong = req.params.truong;
    let query = '';

    // Cấu hình truy vấn dựa trên trường yêu cầu
    switch (truong) {
        case 'ma-vt':
            query = 'SELECT DISTINCT ma_vat_tu FROM public.vat_tu WHERE ma_vat_tu IS NOT NULL ORDER BY ma_vat_tu ASC';
            break;
        case 'nhom-vt':
            query = 'SELECT DISTINCT nhom_vat_tu FROM public.vat_tu WHERE nhom_vat_tu IS NOT NULL ORDER BY nhom_vat_tu ASC';
            break;
        case 'ma-kho':
            query = 'SELECT DISTINCT ma_kho FROM public.vat_tu WHERE ma_kho IS NOT NULL ORDER BY ma_kho ASC';
            break;
        case 'ncc':
            query = 'SELECT DISTINCT nha_cung_cap FROM public.vat_tu WHERE nha_cung_cap IS NOT NULL ORDER BY nha_cung_cap ASC';
            break;
        default:
            return res.status(400).json({ error: "Trường không hợp lệ" });
    }

    try {
        const result = await pool.query(query);
        // Trả về mảng các giá trị duy nhất
        const data = result.rows.map(r => Object.values(r)[0]);
        res.json(data);
    } catch (err) {
        console.error(`Lỗi lấy gợi ý ${truong}:`, err.message);
        res.status(500).json({ error: "Lỗi máy chủ" });
    }
});

router.post('/xuat-kho', async (req, res) => {
    const client = await pool.connect();
    try {
        const { ma_vat_tu, so_luong_xuat, ma_khoa_phong } = req.body;
        if (!ma_vat_tu || !so_luong_xuat || so_luong_xuat <= 0) return res.status(400).json({ error: "Dữ liệu không hợp lệ" });

        await client.query('BEGIN');

        // 1. Khóa và kiểm tra tồn kho tổng
        const check_ton = await client.query('SELECT so_luong_ton FROM public.vat_tu WHERE ma_vat_tu = $1 FOR UPDATE', [ma_vat_tu]);
        if (check_ton.rows.length === 0 || check_ton.rows[0].so_luong_ton < so_luong_xuat) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: "Tồn kho không đủ!" });
        }

        // 2. Thuật toán FEFO: Quét các Lô theo thứ tự hạn sử dụng gần nhất
        const lo_res = await client.query(`SELECT id, so_luong_con FROM public.lo_vat_tu WHERE ma_vat_tu = $1 AND so_luong_con > 0 ORDER BY han_su_dung ASC FOR UPDATE`, [ma_vat_tu]);
        let remaining_to_deduct = so_luong_xuat;

        for (let lot of lo_res.rows) {
            if (remaining_to_deduct <= 0) break;
            if (lot.so_luong_con >= remaining_to_deduct) {
                await client.query(`UPDATE public.lo_vat_tu SET so_luong_con = so_luong_con - $1 WHERE id = $2`, [remaining_to_deduct, lot.id]);
                remaining_to_deduct = 0;
            } else {
                await client.query(`UPDATE public.lo_vat_tu SET so_luong_con = 0 WHERE id = $1`, [lot.id]);
                remaining_to_deduct -= lot.so_luong_con;
            }
        }

        // 3. Trừ tổng kho
        await client.query('UPDATE public.vat_tu SET so_luong_ton = so_luong_ton - $1 WHERE ma_vat_tu = $2', [so_luong_xuat, ma_vat_tu]);

        // 4. Lưu lịch sử (Giả sử bạn có bảng lich_su_xuat)
        await client.query(`INSERT INTO public.lich_su_xuat (ma_vat_tu, so_luong, ma_khoa_phong, ngay_xuat) VALUES ($1, $2, $3, NOW())`, [ma_vat_tu, so_luong_xuat, ma_khoa_phong]);

        await client.query('COMMIT');
        res.status(200).json({ message: "Xuất kho FEFO thành công!" });
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: "Lỗi hệ thống khi xuất kho." });
    } finally { client.release(); }
});

router.get('/thong-tin/:ma', async (req, res) => {
    try {
        const result = await pool.query('SELECT ten_vat_tu FROM public.vat_tu WHERE ma_vat_tu = $1', [req.params.ma]);
        if (result.rows.length > 0) {
            res.json(result.rows[0]);
        } else {
            res.status(404).json({ error: "Không tìm thấy" });
        }
    } catch (err) {
        res.status(500).json({ error: "Lỗi server" });
    }
});

router.get('/goi-y-xuat-vattu', async (req, res) => {
    const result = await pool.query('SELECT DISTINCT ma_vat_tu, ten_vat_tu FROM public.vat_tu ORDER BY ten_vat_tu ASC');
    res.json(result.rows);
});

// 1. Lấy cảnh báo (Vật tư sắp hết hạn hoặc tồn kho thấp)
router.get('/dashboard/canh-bao', async (req, res) => {
    try {
        const query = `
            SELECT v.ten_vat_tu, v.ma_vat_tu,
                   CASE
                       WHEN l.han_su_dung < CURRENT_DATE THEN 'Đã hết hạn (' || to_char(l.han_su_dung, 'DD/MM/YYYY') || ')'
                       WHEN l.han_su_dung <= CURRENT_DATE + INTERVAL '30 days' THEN 'Sắp hết hạn (' || to_char(l.han_su_dung, 'DD/MM/YYYY') || ')'
                       ELSE 'Tồn kho thấp (' || v.so_luong_ton || '/' || v.muc_toi_thieu || ')'
                   END as noi_dung_canh_bao
            FROM public.vat_tu v
            LEFT JOIN public.lo_vat_tu l ON v.ma_vat_tu = l.ma_vat_tu AND l.so_luong_con > 0
            WHERE v.so_luong_ton <= v.muc_toi_thieu 
               OR l.han_su_dung <= CURRENT_DATE + INTERVAL '30 days'
            ORDER BY 
               CASE WHEN l.han_su_dung < CURRENT_DATE THEN 1
                    WHEN l.han_su_dung <= CURRENT_DATE + INTERVAL '30 days' THEN 2
                    ELSE 3 END,
               l.han_su_dung ASC NULLS LAST
            LIMIT 5;
        `;
        const result = await pool.query(query);
        res.status(200).json(result.rows);
    } catch (err) {
        console.error("Lỗi lấy cảnh báo:", err.message);
        res.status(500).json({ error: "Lỗi hệ thống khi tải cảnh báo" });
    }
});

// 2. Lấy Top 5 vật tư xuất nhiều nhất
// Thêm điều kiện WHERE x.ngay_xuat >= CURRENT_DATE - INTERVAL '1 month'
router.get('/dashboard/top-xuat', async (req, res) => {
    try {
        const query = `
            SELECT v.ma_vat_tu, v.ten_vat_tu, v.ma_kho, v.nha_cung_cap,
                   SUM(x.so_luong) as tong_xuat
            FROM public.lich_su_xuat x
            JOIN public.vat_tu v ON x.ma_vat_tu = v.ma_vat_tu
            WHERE x.ngay_xuat >= CURRENT_DATE - INTERVAL '1 month' -- 🔥 ĐÃ BỔ SUNG: Chỉ lọc trong 1 tháng gần đây
            GROUP BY v.ma_vat_tu, v.ten_vat_tu, v.ma_kho, v.nha_cung_cap
            ORDER BY tong_xuat DESC
            LIMIT 5;
        `;
        const result = await pool.query(query);
        res.status(200).json(result.rows);
    } catch (err) {
        console.error("Lỗi lấy top xuất:", err.message);
        res.status(500).json({ error: "Lỗi hệ thống khi tải top xuất" });
    }
});


// ===================================================================================
// 3. API BÁO CÁO (Đã Fix lỗi Excel trắng bằng cách JOIN với bảng vat_tu)
// ===================================================================================
router.get('/bao-cao/tong-hop', async (req, res) => {
    try {
        const { tuNgay, denNgay } = req.query;
        const endOfDay = denNgay + ' 23:59:59';

        // JOIN bảng lịch sử nhập với vat_tu để lấy Tên, Kho, NCC
        const resNhap = await pool.query(`
            SELECT n.ma_vat_tu, v.ten_vat_tu, v.ma_kho, v.nha_cung_cap, 
                   n.so_luong_nhap, n.gia_nhap, n.so_lot as so_lo_san_xuat, n.han_su_dung, n.ngay_nhap 
            FROM public.lich_su_nhap n
            LEFT JOIN public.vat_tu v ON n.ma_vat_tu = v.ma_vat_tu
            WHERE n.ngay_nhap >= $1 AND n.ngay_nhap <= $2
        `, [tuNgay, endOfDay]);

        // JOIN bảng lịch sử xuất với vat_tu để lấy Tên, Kho xuất
        const resXuat = await pool.query(`
            SELECT x.ma_vat_tu, v.ten_vat_tu, v.ma_kho, v.nha_cung_cap,
                   x.so_luong as so_luong_xuat, x.ma_khoa_phong, x.ngay_xuat 
            FROM public.lich_su_xuat x
            LEFT JOIN public.vat_tu v ON x.ma_vat_tu = v.ma_vat_tu
            WHERE x.ngay_xuat >= $1 AND x.ngay_xuat <= $2
        `, [tuNgay, endOfDay]);

        const resSapHetHan = await pool.query(`
            SELECT v.ma_vat_tu, v.ten_vat_tu, v.ma_kho, v.nha_cung_cap, l.so_luong_con as so_luong_ton, l.han_su_dung 
            FROM public.lo_vat_tu l 
            JOIN public.vat_tu v ON l.ma_vat_tu = v.ma_vat_tu 
            WHERE l.han_su_dung >= CURRENT_DATE AND l.han_su_dung <= CURRENT_DATE + INTERVAL '30 days' AND l.so_luong_con > 0
        `);

        const resHetHan = await pool.query(`
            SELECT v.ma_vat_tu, v.ten_vat_tu, v.ma_kho, v.nha_cung_cap, l.so_luong_con as so_luong_ton, l.han_su_dung 
            FROM public.lo_vat_tu l 
            JOIN public.vat_tu v ON l.ma_vat_tu = v.ma_vat_tu 
            WHERE l.han_su_dung < CURRENT_DATE AND l.so_luong_con > 0
        `);

        res.status(200).json({ nhap: resNhap.rows, xuat: resXuat.rows, sapHetHan: resSapHetHan.rows, hetHan: resHetHan.rows });
    } catch (err) { res.status(500).json({ error: "Lỗi xuất báo cáo" }); }
});

// =========================================================================
// API MỚI ĐỘC LẬP: TẠO NHANH VẬT TƯ (TỪ HEADER)
// =========================================================================
router.post('/tao-nhanh', async (req, res) => {
    try {
        const { ma_vat_tu, ten_vat_tu, nhom_vat_tu, don_vi_tinh } = req.body;
        await pool.query(`INSERT INTO public.vat_tu (ma_vat_tu, ten_vat_tu, nhom_vat_tu, don_vi_tinh, so_luong_ton, gia_nhap, muc_toi_thieu) VALUES ($1, $2, $3, $4, 0, 0, 100)`, [ma_vat_tu, ten_vat_tu, nhom_vat_tu, don_vi_tinh]);
        res.status(201).send('Tạo thành công.');
    } catch (err) { res.status(500).send('Lỗi máy chủ'); }
});

// =========================================================================
// API MỚI: DANH SÁCH VẬT TƯ TIÊU HAO (Sắp xếp theo hạn sử dụng FEFO)
// =========================================================================

module.exports = router;