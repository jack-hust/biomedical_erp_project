// FILE LUU TRỮ: frontend/js/auth.js

// 1. LUỒNG TỰ CHẠY (IIFE): Gác cổng kiểm tra Token chống truy cập lậu
(function kiem_tra_gac_cong_he_thong() {
    const token = localStorage.getItem('erp_token');
    const userJson = localStorage.getItem('erp_user');

    // Nếu không có Token hợp lệ, dọn sạch bộ nhớ và đá văng ra index.html gốc ngoài pages/
    if (!token || !userJson) {
        localStorage.clear();
        // Kiểm tra nếu đang nằm trong thư mục con pages/ thì lùi 1 cấp để ra gốc
        if (window.location.pathname.includes('/pages/')) {
            window.location.href = '../index.html';
        } else {
            window.location.href = 'index.html';
        }
        return;
    }

    // Nếu có Token, chờ giao diện load xong rồi tự động đồng bộ dữ liệu
    document.addEventListener("DOMContentLoaded", () => {
        const userJson = localStorage.getItem('erp_user'); // Lấy cục thông tin tài khoản lưu từ API Login

        if (userJson) {
            const user = JSON.parse(userJson);

            // A. NẠP CHO THANH MENU SIDEBAR (NẾU CÓ)
            const sidebarName = document.getElementById('sidebar-user-name');
            const sidebarRole = document.getElementById('sidebar-user-role');
            const sidebarAvatar = document.getElementById('sidebar-avatar');

            if (sidebarName) sidebarName.innerText = user.ho_ten;
            if (sidebarRole) sidebarRole.innerText = user.chuc_vu;
            if (sidebarAvatar) {
                const tenKhongDau = user.ho_ten.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                sidebarAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(tenKhongDau)}&background=0064e0&color=fff&bold=true`;
            }

            // B. NẠP CHO KHỐI DROPDOWN HEADER GÓC PHẢI (MỚI KHỚP ID)
            const headerName = document.getElementById('header-user-name');
            const headerRole = document.getElementById('header-user-role');
            const headerAvatar = document.getElementById('header-avatar');

            if (headerName) headerName.innerText = user.ho_ten; // Đổ họ tên thực tế (VD: Nguyễn Văn An)
            if (headerRole) headerRole.innerText = user.chuc_vu; // Đổ chức vụ thực tế (VD: Quản trị viên hệ thống)

            // Thuật toán tự động tách lấy 2 chữ cái đầu của Tên để làm Avatar ký tự (VD: Nguyễn Văn An -> AN)
            if (headerAvatar && user.ho_ten) {
                const mangTu = user.ho_ten.trim().split(' ');
                let chuVietTat = '';
                if (mang_tu.length >= 2) {
                    // Lấy chữ cái đầu của họ và chữ cái đầu của tên
                    const ho = mang_nhom_tu[0].charAt(0);
                    const ten = mang_nhan_thu[mang_nhan_thu.length - 1].charAt(0);
                    chuoi_avatar = (ho + ten).toUpperCase();
                } else {
                    chuoi_van_ban_phu = user.ho_ten.substring(0, 2).toUpperCase();
                }

                // Ép tách lấy chữ cái không dấu chuẩn quốc tế để hiển thị
                const initials = user.ho_ten.split(' ').map(n => n[0]).join('').slice(-2).toUpperCase();
                headerAvatar.innerText = initials;
            }
        }
    });
})();

// FILE: frontend/js/auth.js

// 1. Đồng bộ thông tin Avatar, Tên, Chức vụ khi trang vừa tải xong
document.addEventListener("DOMContentLoaded", () => {
    const userJson = localStorage.getItem('erp_user');

    if (userJson) {
        const user = JSON.parse(userJson);

        // Tìm các phần tử theo ID ta đã đặt ở Bước 1
        const avatarEl = document.getElementById('sidebar-avatar');
        const nameEl = document.getElementById('sidebar-user-name');
        const roleEl = document.getElementById('sidebar-user-role');

        // Điền dữ liệu vào
        if (nameEl) nameEl.innerText = user.ho_ten;
        if (roleEl) roleEl.innerText = user.chuc_vu;

        // Tự động tạo Avatar chữ cái đầu (như đã hướng dẫn ở trên)
        if (avatarEl) {
            const tenKhongDau = user.ho_ten.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            avatarEl.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(tenKhongDau)}&background=0064e0&color=fff&bold=true`;
        }
    }
});

// 2. Hàm Đăng xuất dùng chung (giữ nguyên logic cũ)
function dang_xuat_he_thong() {
    if (confirm("Xác nhận đăng xuất khỏi hệ thống?")) {
        localStorage.clear();
        window.location.href = '../index.html';
    }
}