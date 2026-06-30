// =========================================================
// 1. NHÓM CHỨC NĂNG XỬ LÝ ĐỒNG BỘ DỮ LIỆU DASHBOARD (API)
// =========================================================

async function dong_bo_du_lieu_dashboard() {
    try {
        // =========================================================================
        // 1. LẤY CÁC CHỈ SỐ THỐNG KÊ TỔNG HỢP (ĐÃ ĐỒNG BỘ KIỂM ĐỊNH)
        // =========================================================================
        const res_stats = await fetch('/api/dashboard/stats');
        const stats = await res_stats.json();

        const tong_thiet_bi = stats.tong_thiet_bi !== undefined ? stats.tong_thiet_bi : 0;
        const tong_vat_tu = stats.tong_vat_tu !== undefined ? stats.tong_vat_tu : 0;
        const thiet_bi_hoat_dong = stats.thiet_bi_hoat_dong !== undefined ? stats.thiet_bi_hoat_dong : 0;
        const thiet_bi_loi = stats.thiet_bi_loi !== undefined ? stats.thiet_bi_loi : 0;

        // 🔥 ĐÃ ĐỔI: Tiếp nhận trực tiếp các thuộc tính kiểm định thời gian thực từ API mới
        const thiet_bi_sap_kiem_dinh = stats.sap_kiem_dinh !== undefined ? stats.sap_kiem_dinh : 0;
        const thiet_bi_qua_kiem_dinh = stats.qua_kiem_dinh !== undefined ? stats.qua_kiem_dinh : 0;
        const ton_kho_thap = stats.ton_kho_thap !== undefined ? stats.ton_kho_thap : 0;

        // Bắn số liệu thống kê ra các Card KPI ngoài trang chủ
        if (document.getElementById('stat-tong-thiet-bi'))
            document.getElementById('stat-tong-thiet-bi').innerText = Number(tong_thiet_bi).toLocaleString('vi-VN');

        if (document.getElementById('stat-tong-vat-tu'))
            document.getElementById('stat-tong-vat-tu').innerText = Number(tong_vat_tu).toLocaleString('vi-VN');

        if (document.getElementById('stat-thiet-bi-hoat-dong'))
            document.getElementById('stat-thiet-bi-hoat-dong').innerText = Number(thiet_bi_hoat_dong).toLocaleString('vi-VN');

        if (document.getElementById('stat-thiet-bi-loi'))
            document.getElementById('stat-thiet-bi-loi').innerText = Number(thiet_bi_loi).toLocaleString('vi-VN');

        // 🔥 ĐÃ ĐỔI: Gán dữ liệu chính xác vào các ID hộp chứa kiểm định mới trên giao diện HTML
        if (document.getElementById('stat-thiet-bi-sap-kiem-dinh'))
            document.getElementById('stat-thiet-bi-sap-kiem-dinh').innerText = Number(thiet_bi_sap_kiem_dinh).toLocaleString('vi-VN');

        if (document.getElementById('stat-thiet-bi-qua-kiem-dinh'))
            document.getElementById('stat-thiet-bi-qua-kiem-dinh').innerText = Number(thiet_bi_qua_kiem_dinh).toLocaleString('vi-VN');

        if (document.getElementById('stat-ton-kho-thap'))
            document.getElementById('stat-ton-kho-thap').innerText = Number(ton_kho_thap).toLocaleString('vi-VN');

        const el_label_thap = document.getElementById('stat-label-vattu-thap');
        if (el_label_thap) {
            el_label_thap.innerText = `${Number(ton_kho_thap)} mặt hàng hụt định mức`;
        }

        const tong_gia_tri = stats.tong_gia_tri_tai_san !== undefined ? stats.tong_gia_tri_tai_san : '0,00';
        const chi_phi_sua_chua = stats.chi_phi_sua_chua_thang !== undefined ? stats.chi_phi_sua_chua_thang : '0,00';
        const chi_phi_bao_tri = stats.chi_phi_bao_tri_nam !== undefined ? stats.chi_phi_bao_tri_nam : '0,00';

        // Bọc an toàn phương thức xử lý chuỗi tránh lỗi null-pointer
        if (document.getElementById('stat-tong-gia-tri-tai-san'))
            document.getElementById('stat-tong-gia-tri-tai-san').innerText = tong_gia_tri.toString().replace(' tỷ', '').trim();

        if (document.getElementById('stat-chi-phi-sua-chua-thang'))
            document.getElementById('stat-chi-phi-sua-chua-thang').innerText = chi_phi_sua_chua.toString().replace(' triệu', '').trim();

        if (document.getElementById('stat-chi-phi-bao-tri-nam'))
            document.getElementById('stat-chi-phi-bao-tri-nam').innerText = chi_phi_bao_tri.toString().replace(' tỷ', '').trim();

        // =========================================================================
        // 2. LẤY DANH SÁCH SỰ CỐ KHẨN CẤP
        // =========================================================================
        const res_su_co = await fetch('/api/dashboard/su-co');
        if (res_su_co.ok) {
            const danh_sach_su_co = await res_su_co.json();
            const khong_gian_bang = document.getElementById('bang-su-co-body');
            if (khong_gian_bang) {
                khong_gian_bang.innerHTML = '';
                danh_sach_su_co.forEach(sc => {
                    khong_gian_bang.innerHTML += `
                        <div class="p-3 bg-red-50/40 dark:bg-red-950/10 border-l-4 border-red-500 rounded-r-xl flex justify-between items-center text-xs animate-fade-in">
                            <div>
                                <p class="font-bold text-gray-900 dark:text-gray-100">${sc.ten_thiet_bi}</p>
                                <p class="text-[11px] text-gray-400 font-medium mt-0.5">Khoa: ${sc.ten_khoa} • Lỗi: ${sc.noi_dung_loi}</p>
                            </div>
                            <span class="text-[10px] font-bold text-red-600 bg-red-100/80 dark:bg-red-500/10 dark:text-red-400 px-2 py-0.5 rounded-md shrink-0 ml-2">Vừa xong</span>
                        </div>`;
                });
            }
        }

        // =========================================================================
        // 3. DANH SÁCH "TOP 5 VẬT TƯ TIÊU HAO NHANH"
        // =========================================================================
        const res_top_vt = await fetch('/api/dashboard/top-vat-tu');
        if (res_top_vt.ok) {
            const danh_sach_vt = await res_top_vt.json();
            const khung_vat_tu = document.getElementById('top-vat-tu-container');

            if (khung_vat_tu && danh_sach_vt.length > 0) {
                khung_vat_tu.innerHTML = '';
                const max_xuat = Math.max(...danh_sach_vt.map(v => parseInt(v.luong_cap_phat) || 1));
                const mang_mau_bars = ['bg-emerald-600', 'bg-emerald-500', 'bg-teal-500', 'bg-teal-400', 'bg-cyan-500'];

                danh_sach_vt.forEach((vt, index) => {
                    const luong_xuat = parseInt(vt.luong_cap_phat) || 0;
                    const phan_tram_width = Math.max(Math.round((luong_xuat / max_xuat) * 100), 15);
                    const mau_thanh_bar = mang_mau_bars[index] || 'bg-teal-500';

                    khung_vat_tu.innerHTML += `
                        <div class="space-y-1 animate-fade-in">
                            <div class="flex justify-between text-gray-700 dark:text-slate-300">
                                <span class="truncate pr-2 text-gray-950 dark:text-slate-200 font-medium">${vt.ten_vat_tu}</span>
                                <span class="font-mono text-emerald-600 dark:text-emerald-400 font-bold">${Number(luong_xuat).toLocaleString('vi-VN')} đv</span>
                            </div>
                            <div class="w-full bg-gray-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                <div class="${mau_thanh_bar} h-full transition-all duration-500" style="width: ${phan_tram_width}%"></div>
                            </div>
                        </div>`;
                });
            }
        }

        // =========================================================================
        // 4. DANH SÁCH "TOP 5 THIẾT BỊ HAY HỎNG"
        // =========================================================================
        const res_top_tb = await fetch('/api/dashboard/top-thiet-bi-hong');
        if (res_top_tb.ok) {
            const danh_sach_tb = await res_top_tb.json();
            const khung_chua_thiet_bi = document.getElementById('top-thiet-bi-container');

            if (khung_chua_thiet_bi && danh_sach_tb.length > 0) {
                khung_chua_thiet_bi.innerHTML = '';
                const max_sua_chua = Math.max(...danh_sach_tb.map(t => parseInt(t.so_lan_sua) || 1));
                const mang_mau_bars_tb = ['bg-blue-600', 'bg-blue-500', 'bg-blue-400', 'bg-sky-400', 'bg-cyan-400'];

                danh_sach_tb.forEach((tb, index) => {
                    const count_sua = parseInt(tb.so_lan_sua) || 0;
                    const phan_tram_width_tb = Math.max(Math.round((count_sua / max_sua_chua) * 100), 15);
                    const mau_thanh_bar_tb = mang_mau_bars_tb[index] || 'bg-blue-500';

                    khung_chua_thiet_bi.innerHTML += `
                        <div class="space-y-1 animate-fade-in">
                            <div class="flex justify-between text-gray-700 dark:text-slate-300">
                                <span class="truncate pr-2 font-medium text-gray-900 dark:text-slate-200" title="${tb.ten_thiet_bi}">${tb.ten_thiet_bi}</span>
                                <span class="shrink-0 font-mono font-bold text-red-500 dark:text-red-400">${count_sua} lần</span>
                            </div>
                            <div class="w-full bg-gray-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                                <div class="${mau_thanh_bar_tb} h-full transition-all duration-500" style="width: ${phan_tram_width_tb}%"></div>
                            </div>
                        </div>`;
                });
            } else if (khung_chua_thiet_bi) {
                khung_chua_thiet_bi.innerHTML = `<p class="text-center italic text-gray-400 py-4">Chưa có ghi nhận thiết bị hỏng hóc nào.</p>`;
            }
        }

    } catch (error) {
        console.error('Hệ thống không thể kết nối đồng bộ đến máy chủ API backend:', error);
    }
}

// Đăng ký kích hoạt cơ chế tự động chạy đồng bộ dữ liệu ngay khi tải xong trang web
window.addEventListener('DOMContentLoaded', dong_bo_du_lieu_dashboard);


// =========================================================
// 2. NHÓM CHỨC NĂNG ĐIỀU KHIỂN GIAO DIỆN SIDEBAR (UI/UX)
// =========================================================

function toggleStorageMenu() {
    const dropdown = document.getElementById('storage-dropdown');
    const arrow = document.getElementById('storage-arrow');
    dropdown.classList.toggle('hidden');
    arrow.classList.toggle('rotate-180');
}

// Tự động thu gọn cụm menu quản lý kho khi người dùng đang xem trang tổng quan
if (window.location.pathname.includes('dashboard.html') || window.location.pathname.endsWith('/')) {
    const dropdown = document.getElementById('storage-dropdown');
    const arrow = document.getElementById('storage-arrow');
    if (dropdown) dropdown.classList.add('hidden');
    if (arrow) arrow.classList.add('rotate-180');
}

(function kiem_tra_gac_cong_he_thong() {
    const token = localStorage.getItem('erp_token');
    const userJson = localStorage.getItem('erp_user');

    // 1. Kiểm tra gác cổng quyền truy cập an toàn
    if (!token || !userJson) {
        localStorage.clear();
        // Kiểm tra nếu đang nằm trong thư mục con pages/ thì lùi 1 cấp để ra trang chủ gốc ngoài
        if (window.location.pathname.includes('/pages/')) {
            window.location.href = '../index.html';
        } else {
            window.location.href = 'index.html';
        }
        return;
    }

    // 2. Chờ cây thư mục DOM sẵn sàng để đổ dữ liệu từ PostgreSQL lên toàn bộ giao diện cùng lúc
    document.addEventListener("DOMContentLoaded", () => {
        try {
            const user = JSON.parse(userJson);

            // --- A. ĐỒNG BỘ CHO THANH MENU SIDEBAR CHÍNH ---
            const sidebarName = document.getElementById('sidebar-user-name');
            const sidebarRole = document.getElementById('sidebar-user-role');
            const sidebarAvatar = document.getElementById('sidebar-avatar');

            if (sidebarName) sidebarName.innerText = user.ho_ten;
            if (sidebarRole) sidebarRole.innerText = user.chuc_vu;
            if (sidebarAvatar) {
                const tenKhongDau = user.ho_ten.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                sidebarAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(tenKhongDau)}&background=0064e0&color=fff&bold=true`;
            }

            // --- B. ĐỒNG BỘ CHO NÚT BẤM HIỂN THỊ PHÍA NGOÀI HEADER ---
            const txtNameBtn = document.getElementById('header-user-name-btn');
            const txtRoleBtn = document.getElementById('header-user-role-btn');
            const avatarBtn = document.getElementById('header-avatar-btn');

            if (txtNameBtn) txtNameBtn.innerText = user.ho_ten;
            if (txtRoleBtn) txtRoleBtn.innerText = user.chuc_vu;

            // --- C. ĐỒNG BỘ CHO KHUNG PANEL MENU DROPDOWN PHÍA TRONG ---
            const txtNameMenu = document.getElementById('header-user-name');
            const txtRoleMenu = document.getElementById('header-user-role');
            const avatarMenu = document.getElementById('header-avatar');

            if (txtNameMenu) txtNameMenu.innerText = user.ho_ten;
            if (txtRoleMenu) txtRoleMenu.innerText = user.chuc_vu;

            // --- D. THUẬT TOÁN TÁCH CHỮ CÁI ĐẠI DIỆN CHỐNG SẬP LUỒNG ---
            if (user.ho_ten) {
                const danhSachTu = user.ho_ten.trim().split(/\s+/);
                let chuoiVietTat = '';

                if (danhSachTu.length >= 2) {
                    const chuDau = danhSachTu[0].charAt(0);
                    const chuCuoi = danhSachTu[danhSachTu.length - 1].charAt(0);
                    chuoiVietTat = chuDau + chuCuoi;
                } else if (danhSachTu.length === 1) {
                    chuoiVietTat = danhSachTu[0].substring(0, 2);
                }

                // Khử sạch hoàn toàn dấu tiếng Việt để hiển thị chữ in hoa sắc nét (VD: Lê Bình -> LB)
                const initialsSạch = chuoiVietTat.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

                if (avatarBtn) avatarBtn.innerText = initialsSạch;
                if (avatarMenu) avatarMenu.innerText = initialsSạch;
            }

            // --- E. THUẬT TOÁN ẨN GIẤU CHỨC NĂNG PHÂN QUYỀN (GIỮ NGUYÊN GỐC) ---
            if (user.quyen === 'Engineer') {
                const tabHopDong = document.getElementById('tab-btn-hop-dong-vattu');
                if (tabHopDong) tabHopDong.style.display = 'none';
            }
            else if (user.quyen === 'Staff') {
                const nutThemDoiTac = document.querySelector('button[onclick*="toggleModal"]');
                const nutLapKeHoach = document.querySelector('button[onclick*="mo_modal_lap_ke_hoach_doi_tac"]');

                if (nutThemDoiTac) nutThemDoiTac.style.display = 'none';
                if (nutLapKeHoach) nutLapKeHoach.style.display = 'none';

                if (document.getElementById('tab-btn-hop-dong-vattu')) document.getElementById('tab-btn-hop-dong-vattu').style.display = 'none';
                if (document.getElementById('tab-btn-nha-cung-cap')) document.getElementById('tab-btn-nha-cung-cap').style.display = 'none';
            }

        } catch (errorCrash) {
            console.error("❌ Lỗi xử lý nạp hồ sơ hiển thị tài khoản Header:", errorCrash);
        }
    });
})();

// Hàm Đăng xuất hệ thống dùng chung cho toàn bộ dự án
function dang_xuat_he_thong() {
    if (confirm("Xác nhận đăng xuất khỏi hệ thống Biomedical ERP?")) {
        localStorage.clear();
        if (window.location.pathname.includes('/pages/')) {
            window.location.href = '../index.html';
        } else {
            window.location.href = 'index.html';
        }
    }
}