// =================================================================
// SYSTEM & MANUAL DARK MODE CONTROL SWITCHER & SIDEBAR CONTROL (THEME.JS)
// =================================================================

/**
 * Tự động kiểm tra và áp dụng giao diện Sáng/Tối dựa trên bộ nhớ
 * trình duyệt hoặc cấu hình mặc định của Hệ điều hành.
 */
function applySystemTheme() {
    const savedTheme = localStorage.getItem('theme');
    const darkModeIcon = document.getElementById('dark-mode-icon');

    if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
        if (darkModeIcon) darkModeIcon.className = "fa-solid fa-moon text-sm text-blue-400";
    } else if (savedTheme === 'light') {
        document.documentElement.classList.remove('dark');
        if (darkModeIcon) darkModeIcon.className = "fa-solid fa-sun text-sm text-amber-500";
    } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (prefersDark) {
            document.documentElement.classList.add('dark');
            if (darkModeIcon) darkModeIcon.className = "fa-solid fa-moon text-sm text-blue-400";
        } else {
            document.documentElement.classList.remove('dark');
            if (darkModeIcon) darkModeIcon.className = "fa-solid fa-sun text-sm text-amber-500";
        }
    }
}

/**
 * Hàm điều phối thực thi khi người dùng click vào nút Toggle chuyển đổi trên Header
 */
function toggleDarkMode() {
    const htmlElement = document.documentElement;
    const targetIcon = document.getElementById('dark-mode-icon');

    if (htmlElement.classList.contains('dark')) {
        htmlElement.classList.remove('dark');
        if (targetIcon) targetIcon.className = "fa-solid fa-sun text-sm text-amber-500";
        localStorage.setItem('theme', 'light');
    } else {
        htmlElement.classList.add('dark');
        if (targetIcon) targetIcon.className = "fa-solid fa-moon text-sm text-blue-400";
        localStorage.setItem('theme', 'dark');
    }
}

// 🟢 HÀM ĐIỀU KHIỂN & TỰ ĐỘNG ĐÓNG TAB QUẢN LÝ KHO KHI CHUYỂN PHÂN HỆ KHÁC
function toggleStorageMenu() {
    const dropdown = document.getElementById('storage-dropdown');
    const arrow = document.getElementById('storage-arrow');
    if (dropdown) dropdown.classList.toggle('hidden');
    if (arrow) arrow.classList.toggle('rotate-180');
}

function autoSyncSidebarStorageMenu() {
    const dropdown = document.getElementById('storage-dropdown');
    const arrow = document.getElementById('storage-arrow');
    if (!dropdown) return;

    const currentPath = window.location.pathname.toLowerCase();
    const isKhoPage = currentPath.includes('thietbi') || currentPath.includes('vattu') || currentPath.includes('sinhmavattu');

    if (isKhoPage) {
        dropdown.classList.remove('hidden');
        if (arrow) arrow.classList.add('rotate-180');
    } else {
        dropdown.classList.add('hidden');
        if (arrow) arrow.classList.remove('rotate-180');
    }
}

// Gắn trực tiếp vào window để mọi thẻ HTML inline onclick="toggleStorageMenu()" gọi được mượt mà
window.toggleStorageMenu = toggleStorageMenu;

// LẮNG NGHE SỰ BIẾN ĐỔI CHẾ ĐỘ CỦA HỆ ĐIỀU HÀNH THEO THỜI GIAN THỰC (REAL-TIME)
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!localStorage.getItem('theme')) {
        applySystemTheme();
    }
});

// Chạy kích hoạt quét giao diện ngay lập tức khi nạp script
applySystemTheme();

// 🟢 TỰ ĐỘNG ÉP TOÀN BỘ CÁC Ô CHỌN NGÀY (INPUT TYPE=DATE) HIỂN THỊ CHUẨN ĐỊNH DẠNG NGÀY/THÁNG/NĂM (DD/MM/YYYY)
function initGlobalDateFormat() {
    if (typeof flatpickr !== 'undefined') {
        flatpickr("input[type=date]", {
            dateFormat: "Y-m-d",
            altInput: true,
            altFormat: "d/m/Y",
            locale: typeof flatpickr.l10ns !== 'undefined' && flatpickr.l10ns.vn ? flatpickr.l10ns.vn : "default",
            onChange: function(selectedDates, dateStr, instance) {
                const event = new Event('change', { bubbles: true });
                instance.element.dispatchEvent(event);
            }
        });
    }
}

// Chạy lại khi DOM hoàn tất nạp
document.addEventListener('DOMContentLoaded', () => {
    applySystemTheme();
    autoSyncSidebarStorageMenu();
    setTimeout(initGlobalDateFormat, 200);
});