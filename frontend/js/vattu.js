// =========================================================================
// PHÂN HỆ QUẢN LÝ VẬT TƯ Y TẾ - FRONTEND LOGIC
// =========================================================================
let trang_hien_tai_vattu = 1;
const so_dong_tren_trang_vattu = 10;

// Khởi chạy đồng bộ danh sách khi trang được tải hoàn tất
document.addEventListener("DOMContentLoaded", () => {
    console.log("🚀 Phân hệ Quản lý vật tư tiêu hao y tế khởi động!");
    tai_danh_sach_nhom_dong(); // 👉 Thêm mới: Nạp nhóm vật tư động
    tai_danh_sach_hang_dong(); // Nạp hãng sản xuất động
    dong_bo_danh_sach_vattu();
    tai_chi_so_kpi_vattu(); // Kích hoạt kéo số liệu cho 5 ô thẻ
    if (typeof tai_chi_so_kpi_vattu === "function") tai_chi_so_kpi_vattu();
});


// Hàm gọi API Backend để nạp số liệu lên 5 ô thẻ thống kê
async function tai_chi_so_kpi_vattu() {
    try {
        const response = await fetch('/api/vattu/thong-ke/kpi');
        if (!response.ok) throw new Error("Không lấy được dữ liệu thống kê KPI");

        const kpi = await response.json();

        // 1. Ghi đè số liệu Tổng danh mục vật tư
        if(document.getElementById('kpi-tong-vattu')) {
            document.getElementById('kpi-tong-vattu').innerText = parseInt(kpi.tong_vat_tu).toLocaleString('vi-VN');
        }

        // 2. Ghi đè số lượng mặt hàng Tồn kho thấp
        if(document.getElementById('kpi-ton-kho-thap')) {
            document.getElementById('kpi-ton-kho-thap').innerText = parseInt(kpi.ton_kho_thap).toLocaleString('vi-VN');
        }

        // 3. Ghi đè số lượng Sắp hết hạn và Đã hết hạn
        if(document.getElementById('kpi-sap-het-han')) {
            document.getElementById('kpi-sap-het-han').innerText = kpi.sap_het_han;
        }
        if(document.getElementById('kpi-da-het-han')) {
            document.getElementById('kpi-da-het-han').innerText = kpi.het_han;
        }

        // 4. Định dạng và hiển thị giá trị tiền tệ tổng kho tài sản
        if(document.getElementById('kpi-gia-tri-kho')) {
            const tong_tien = parseFloat(kpi.gia_tri_ton_kho);
            if (tong_tien >= 1000000000) {
                // Nếu số tiền lớn hơn hoặc bằng 1 tỷ VND, rút gọn thành định dạng tỷ cho tinh gọn giao diện
                document.getElementById('kpi-gia-tri-kho').innerHTML = `${(tong_tien / 1000000000).toFixed(2)} tỷ <span class="text-xs text-gray-400 font-bold">VND</span>`;
            } else {
                document.getElementById('kpi-gia-tri-kho').innerHTML = `${tong_tien.toLocaleString('vi-VN')} <span class="text-xs text-gray-400 font-bold">đ</span>`;
            }
        }

    } catch (error) {
        console.error("❌ Gặp lỗi trong tiến trình nạp chỉ số thống kê kho:", error);
    }
}

// Hàm gọi API lấy danh sách vật tư từ Backend và đổ vào bảng HTML
async function dong_bo_danh_sach_vattu() {
    try {
        const nhom = document.getElementById('select-nhom-vattu')?.value || 'all';
        const hang = document.getElementById('select-hang-san-xuat')?.value || 'all';
        const search = document.getElementById('input-tim-kiem')?.value.trim() || '';
        const tuNgay = document.getElementById('loc-tu-ngay')?.value || '';
        const denNgay = document.getElementById('loc-den-ngay')?.value || '';

        // 🔥 ĐÃ SỬA: Bổ sung page và limit truyền lên API Endpoint
        const url = `/api/vattu/danh-sach?nhom=${nhom}&hang=${hang}&search=${encodeURIComponent(search)}&tuNgay=${tuNgay}&denNgay=${denNgay}&page=${trang_hien_tai_vattu}&limit=${so_dong_tren_trang_vattu}`;

        const res = await fetch(url);
        if (!res.ok) throw new Error(`Server trả về lỗi: ${res.status}`);

        // Bóc tách dữ liệu theo Object phân trang mới
        const phan_hoi = await res.json();
        const danh_sach = phan_hoi.data;
        const pagination = phan_hoi.pagination;

        const tbody = document.getElementById('bang-vattu-body');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (danh_sach.length === 0) {
            tbody.innerHTML = `<tr><td colspan="15" class="p-4 text-center text-gray-500">Không có dữ liệu vật tư phù hợp!</td></tr>`;
            if(document.getElementById('thong-tin-phan-trang-vattu')) document.getElementById('thong-tin-phan-trang-vattu').innerText = "Hiển thị 0 vật tư";
            if(document.getElementById('nut-phan-trang-vattu')) document.getElementById('nut-phan-trang-vattu').innerHTML = '';
            return;
        }

        danh_sach.forEach((vt, index) => {
            const ton_kho_lo = parseInt(vt.ton_kho_lo || 0);
            const tong_ton_kho = parseInt(vt.tong_ton_kho || 0);
            const toi_thieu = parseInt(vt.muc_toi_thieu || 100);

            let statusBadge = tong_ton_kho <= toi_thieu
                ? `<span class="bg-red-50 text-red-600 px-2 py-0.5 rounded text-[10px] font-bold border border-red-500/20 animate-pulse">● Cần nhập thêm</span>`
                : `<span class="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded text-[10px] font-bold">● An toàn</span>`;

            let lop_mau_ton = tong_ton_kho <= toi_thieu ? 'text-red-500 font-black animate-pulse' : 'text-gray-900 dark:text-white font-bold';
            let hanDungHienThi = '—';
            let lopMauHanDung = 'text-gray-900 dark:text-white font-bold';

            if (vt.han_su_dung) {
                const d = new Date(vt.han_su_dung);
                if (!isNaN(d)) {
                    hanDungHienThi = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
                    const soNgayConLai = Math.ceil((d - new Date().setHours(0,0,0,0)) / (1000 * 60 * 60 * 24));
                    if (soNgayConLai < 0) lopMauHanDung = 'text-red-600 dark:text-red-500 font-black animate-pulse';
                    else if (soNgayConLai <= 30) lopMauHanDung = 'text-amber-500 dark:text-amber-400 font-black';
                }
            }

            tbody.innerHTML += `
                <tr class="hover:bg-gray-50/80 dark:hover:bg-slate-800/40 transition border-b border-gray-100 dark:border-slate-700/50 text-xs font-medium text-gray-700 dark:text-slate-300">
                    <td class="p-3 text-center"><input type="checkbox" class="rounded border-gray-300"></td>
                    <td class="p-3 text-blue-600 dark:text-blue-400 font-mono font-bold">${vt.ma_vat_tu ?? ''}</td>
                    <td class="p-3 font-bold text-gray-900 dark:text-white">${vt.ten_vat_tu ?? ''}</td>
                    <td class="p-3 text-emerald-600 dark:text-emerald-400 font-semibold">${vt.nhom_vat_tu ?? '—'}</td>
                    <td class="p-3 text-center">${vt.don_vi_tinh ?? '—'}</td>
                    <td class="p-3 text-right font-bold">${Number(vt.gia_nhap || 0).toLocaleString('vi-VN')} đ</td>
                    <td class="p-3">${vt.hang_san_xuat ?? '—'}</td>
                    <td class="p-3 font-mono text-gray-600">${vt.so_lo_san_xuat || '—'}</td>
                    <td class="p-3 text-center ${lopMauHanDung}">${hanDungHienThi}</td>
                    <td class="p-3 text-center ${lop_mau_ton}">${ton_kho_lo}</td>
                    <td class="p-3 text-center">${toi_thieu}</td>
                    <td class="p-3 text-center">${statusBadge}</td>
                    <td class="p-3 text-right">
                        <div class="flex items-center justify-end space-x-3">
                            <button onclick="xem_chi_tiet_vattu(${vt.id ?? 0})" class="text-blue-500 hover:text-blue-700 cursor-pointer"><i class="fa-solid fa-eye"></i></button>
                            <button onclick="mo_modal_sua_vattu(${vt.id ?? 0})" class="text-amber-500 hover:text-amber-700 cursor-pointer"><i class="fa-solid fa-pen-to-square"></i></button>
                            <button onclick="xoa_vattu('${vt.id_lo ?? 0}', '${vt.ma_vat_tu ?? ''}', '${vt.so_lo_san_xuat || ''}')" class="text-red-500 hover:text-red-700 cursor-pointer"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                    </td>
                </tr>`;
        });

        // 🔥 KÍCH HOẠT VẼ THANH ĐIỀU HƯỚNG TRANG VẬT TƯ CHÍNH
        ve_thanh_dieu_huong_phan_trang_vattu(pagination);

    } catch (loi) {
        console.error('LỖI KHÔNG TẢI ĐƯỢC BẢNG:', loi);
    }
}

// 🔥 HÀM BỔ SUNG CHÍNH XÁC: Vẽ nút và kích hoạt sự kiện click nhảy trang
function ve_thanh_dieu_huong_phan_trang_vattu(pagination) {
    const { totalRecords, totalPages, currentPage, limit } = pagination;

    const tu_dong = (currentPage - 1) * limit + 1;
    const den_dong = Math.min(currentPage * limit, totalRecords);

    const txtInfo = document.getElementById('thong-tin-phan-trang-vattu');
    if (txtInfo) {
        txtInfo.innerText = `Hiển thị từ lô dòng thứ ${tu_dong} đến ${den_dong} trong tổng số ${totalRecords} bản ghi danh mục vật tư kho`;
    }

    const khung_chua_nut = document.getElementById('nut-phan-trang-vattu');
    if (!khung_chua_nut) return;
    khung_chua_nut.innerHTML = '';

    // Nút lùi trang
    const disabled_prev = currentPage === 1 ? 'pointer-events-none opacity-40' : 'cursor-pointer';
    let html_nut = `<button onclick="chuyen_trang_vattu(${currentPage - 1})" class="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 ${disabled_prev}"><i class="fa-solid fa-chevron-left text-[10px]"></i></button>`;

    // Vòng lặp in các nút số trang
    for (let i = 1; i <= totalPages; i++) {
        if (i === currentPage) {
            html_nut += `<button class="relative z-10 inline-flex items-center bg-[#0064e0] px-3 py-2 text-xs font-bold text-white focus:z-20">${i}</button>`;
        } else {
            html_nut += `<button onclick="chuyen_trang_vattu(${i})" class="relative inline-flex items-center px-3 py-2 text-xs font-semibold text-gray-900 dark:text-slate-300 border border-gray-300 dark:border-slate-700 cursor-pointer">${i}</button>`;
        }
    }

    // Nút tiến trang
    const disabled_next = currentPage === totalPages ? 'pointer-events-none opacity-40' : 'cursor-pointer';
    html_nut += `<button onclick="chuyen_trang_vattu(${currentPage + 1})" class="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 border border-gray-300 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-700 ${disabled_next}"><i class="fa-solid fa-chevron-right text-[10px]"></i></button>`;

    khung_chua_nut.innerHTML = html_nut;
}

// 🔥 HÀM ĐIỀU HƯỚNG TRANG KHI USER CLICK CHUỘT
function chuyen_trang_vattu(soTrangMoi) {
    trang_hien_tai_vattu = soTrangMoi;
    dong_bo_danh_sach_vattu(); // Gọi lại luồng tải dữ liệu theo trang mới
}
// Hàm kích hoạt tìm kiếm tức thì khi gõ phím
function xu_ly_tim_kiem_vattu() {
    dong_bo_danh_sach_vattu();
}

// Hàm đặt lại bộ lọc
function dat_lai_bo_loc_vattu() {
    trang_hien_tai_vattu = 1; // 🔥 Ép về trang đầu tiên
    if (document.getElementById('select-nhom-vattu')) document.getElementById('select-nhom-vattu').value = 'all';
    if (document.getElementById('select-hang-san-xuat')) document.getElementById('select-hang-san-xuat').value = 'all';
    dong_bo_danh_sach_vattu();
}

// Các hàm đóng mở Modal (Cần bổ sung HTML modal tương ứng)
function mo_modal_them_vattu() { document.getElementById('modal-them-vattu').classList.remove('hidden'); }
function dong_modal_vattu() { document.getElementById('modal-them-vattu').classList.add('hidden'); }

// Xử lý gửi Form thêm mới vật tư lên API
async function xu_ly_luu_vattu(event) {
    event.preventDefault();
    const data = {
        ma_vat_tu: document.getElementById('add-ma-vt').value,
        ten_vat_tu: document.getElementById('add-ten-vt').value,
        nhom_vat_tu: document.getElementById('add-nhom-vt').value,
        don_vi_tinh: document.getElementById('add-dvt').value,
        hang_san_xuat: document.getElementById('add-hang-sx').value,
        gia_nhap: document.getElementById('add-gia-nhap').value,
        so_luong_ton: document.getElementById('add-ton-kho').value,
        muc_toi_thieu: document.getElementById('add-muc-min').value,
        ma_rfid_chip: document.getElementById('add-rfid').value
    };

    try {
        const res = await fetch('/api/vattu/them', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (res.ok) {
            alert("Thêm vật tư thành công!");
            dong_modal_vattu();
            dong_bo_danh_sach_vattu();
        } else {
            alert("Lỗi: " + await res.text());
        }
    } catch (e) { alert("Kết nối API thất bại"); }
}

async function tai_danh_sach_hang_dong() {
    try {
        const res = await fetch('/api/vattu/danh-sach-hang');
        if (!res.ok) return;
        const danh_sach_hang = await res.json();

        const selectHang = document.getElementById('select-hang-san-xuat');
        if (!selectHang) return;

        // Giữ lại option đầu tiên, xóa các option cũ nếu có
        selectHang.innerHTML = '<option value="all">Tất cả hãng</option>';

        danh_sach_hang.forEach(h => {
            selectHang.innerHTML += `<option value="${h.hang_san_xuat}">${h.hang_san_xuat}</option>`;
        });
    } catch (err) {
        console.error("Lỗi nạp danh sách hãng tự động:", err);
    }
}

// Hàm gọi API lấy nhóm vật tư thực tế và render ra giao diện
async function tai_danh_sach_nhom_dong() {
    try {
        const res = await fetch('/api/vattu/danh-sach-nhom');
        if (!res.ok) return;
        const danh_sach_nhom = await res.json();

        const selectNhom = document.getElementById('select-nhom-vattu');
        if (!selectNhom) return;

        // Làm sạch dữ liệu cũ, giữ lại option mặc định
        selectNhom.innerHTML = '<option value="all">Tất cả nhóm vật tư</option>';

        // Đổ dữ liệu động từ PostgreSQL vào select box
        danh_sach_nhom.forEach(n => {
            selectNhom.innerHTML += `<option value="${n.nhom_vat_tu}">${n.nhom_vat_tu}</option>`;
        });
    } catch (err) {
        console.error("Lỗi nạp danh sách nhóm vật tư tự động:", err);
    }
}

// =========================================================================
// LUỒNG XỬ LÝ MỚI: TỰ ĐỘNG HÓA NGHIỆP VỤ NHẬP KHO VẬT TƯ (V2 ĐỘC LẬP)
// =========================================================================

// =========================================================================
// HÀM MỞ MODAL NHẬP / XUẤT KHO VẬT TƯ
// =========================================================================
async function mo_modal_kho(type) {
    const modal = document.getElementById(`modal-${type}-kho`);

    if (!modal) {
        console.warn(`[CẢNH BÁO]: Không tìm thấy modal với ID: modal-${type}-kho`);
        return;
    }

    // 1. Hiển thị modal ngay lập tức để giao diện phản hồi mượt mà
    modal.classList.remove('hidden');

    // 2. Xử lý nạp dữ liệu nền ngầm
    try {
        if (type === 'nhap') {
            // Nạp danh mục vật tư cho form nhập
            await he_thong_tai_danh_muc_vattu_form_nhap();

            // Nếu sau này bạn kích hoạt lại hàm gợi ý, chỉ cần bỏ comment:
            // await nap_goi_y_nhap_kho();
        }
        else if (type === 'xuat') {
            // Đã gỡ bỏ hàm nap_danh_sach_khoa_phong() bị lỗi.
            // Chỉ cần gọi hàm này vì logic lấy khoa phòng đã nằm gọn bên trong nó.
            await nap_goi_y_xuat_kho();
        }
    } catch (error) {
        // Bắt lỗi an toàn, modal vẫn mở để người dùng biết hệ thống đang hoạt động
        console.error(`[LỖI NẠP DỮ LIỆU MODAL ${type.toUpperCase()}]:`, error);
    }
}

function dong_modal_kho(type) {
    // Tìm modal dựa trên loại (xuat hoặc nhap)
    const modal = document.getElementById(`modal-${type}-kho`);

    if (modal) {
        // Thêm class 'hidden' để ẩn modal đi
        modal.classList.add('hidden');
    } else {
        console.error(`Không tìm thấy modal có ID: modal-${type}-kho`);
    }
}

document.getElementById('xuat-ma-vat-tu').addEventListener('blur', async (e) => {
    const maVt = e.target.value;
    if (!maVt) return;

    try {
        const res = await fetch(`/api/vattu/thong-tin/${maVt}`);
        const data = await res.json();
        if (data.ten_vat_tu) {
            document.getElementById('xuat-ten-vat-tu').value = data.ten_vat_tu;
        } else {
            alert("Không tìm thấy mã vật tư này!");
            document.getElementById('xuat-ten-vat-tu').value = "";
        }
    } catch (err) {
        console.error("Lỗi lấy thông tin vật tư:", err);
    }
});

// Hàm đóng Modal nhập kho
function dong_modal_nhap_kho() {
    const modalNhap = document.getElementById('modal-nhap-kho');
    if (modalNhap) modalNhap.classList.add('hidden');
}

// Hàm lấy tất cả vật tư hiện có đổ vào select box để người dùng chọn nhanh khi nhập kho
async function he_thong_tai_danh_muc_vattu_form_nhap() {
    const dataList = document.getElementById('goi-y-ma-vt'); // Trỏ vào datalist, KHÔNG phải input
    if (!dataList) return;

    try {
        const res = await fetch('/api/vattu/danh-sach');
        const danh_sach = await res.json();

        dataList.innerHTML = '';
        // Lưu danh sách vào bộ nhớ tạm để tự động điền giá cho hàm bên dưới
        window.danhSachVatTuNhapKho = danh_sach;

        danh_sach.forEach(vt => {
            // Đối với datalist, 'value' chính là giá trị sẽ tự động điền vào ô Input (Ta cần Mã vật tư)
            dataList.innerHTML += `<option value="${vt.ma_vat_tu}">${vt.ten_vat_tu}</option>`;
        });
    } catch (err) {
        console.error("❌ Lỗi nạp danh mục vật tư vào form nhập:", err);
    }
}

// Tự động bốc tên vật tư và giá nhập cũ hiển thị lên form khi thay đổi select box
function xu_ly_doi_ma_vat_tu_nhap() {
    const selectVattu = document.getElementById('nhap-ma-vat-tu');
    if (!selectVattu) return;

    const optionDaChon = selectVattu.options[selectVattu.selectedIndex];
    const tenVattu = optionDaChon.getAttribute('data-ten') || '';
    const giaCu = optionDaChon.getAttribute('data-gia') || '';

    if (document.getElementById('nhap-ten-vat-tu')) document.getElementById('nhap-ten-vat-tu').value = tenVattu;
    if (document.getElementById('nhap-gia-vattu')) document.getElementById('nhap-gia-vattu').value = giaCu;
}

// Xử lý đẩy dữ liệu phiếu nhập kho lên Backend Express
async function xu_ly_gui_phieu_nhap_kho(event) {
    event.preventDefault();

    // Thu thập dữ liệu từ các ô Input trên UI (Đã loại bỏ nhom_vat_tu và sửa lỗi cú pháp)
    const data = {
        ma_vat_tu: document.getElementById('nhap-ma-vat-tu').value.trim(),
        so_luong_nhap: document.getElementById('nhap-so-luong').value,
        gia_nhap: document.getElementById('nhap-gia-vattu').value,
        so_lo_san_xuat: document.getElementById('nhap-so-lo').value.trim(),
        han_su_dung: document.getElementById('nhap-han-dung').value,
        ma_kho: document.getElementById('nhap-ma-kho').value.trim(),
        nha_cung_cap: document.getElementById('nhap-ncc').value.trim(), // Thêm dấu phẩy bị thiếu ở đây
        ngay_nhap: document.getElementById('nhap-ngay-nhap').value
    };

    try {
        const res = await fetch('/api/vattu/nhap-kho', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const ket_qua = await res.json();
        if (!res.ok) return alert(ket_qua.error || "Gặp sự cố khi thực hiện nhập kho");

        alert(ket_qua.message);

        // Xóa sạch dữ liệu vừa nhập trên form để sẵn sàng cho lần nhập tiếp theo
        event.target.reset();

        // Đóng modal nhập kho
        dong_modal_nhap_kho();

        // Đồng bộ cập nhật lại lưới dữ liệu và các ô KPI thống kê ngoài trang chính
        if (typeof dong_bo_danh_sach_vattu === 'function') dong_bo_danh_sach_vattu();
        if (typeof tai_chi_so_kpi_vattu === 'function') tai_chi_so_kpi_vattu();

    } catch (err) {
        console.error("❌ Lỗi luồng gửi phiếu nhập kho:", err);
        alert("Mất kết nối máy chủ dữ liệu!");
    }
}

async function xu_ly_nhap_kho(event) {
    event.preventDefault();

    // Thu thập đầy đủ các trường thông tin từ form
    const data = {
        ma_vat_tu: document.getElementById('nhap-ma-vat-tu').value,
        so_luong_nhap: document.getElementById('nhap-so-luong').value,
        gia_nhap: document.getElementById('nhap-gia-vattu').value, // Đã bổ sung trường giá
        so_lo_san_xuat: document.getElementById('nhap-so-lo').value,
        han_su_dung: document.getElementById('nhap-han-dung').value,
        ma_kho: document.getElementById('nhap-ma-kho').value,
        nha_cung_cap: document.getElementById('nhap-ncc').value
    };

    try {
        const res = await fetch('/api/vattu/nhap-kho', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const ket_qua = await res.json();

        if (res.ok) {
            alert("Nhập kho thành công!");
            dong_modal_nhap_kho();

            // Làm mới dữ liệu hiển thị
            if (typeof dong_bo_danh_sach_vattu === 'function') dong_bo_danh_sach_vattu();
            if (typeof tai_chi_so_kpi_vattu === 'function') tai_chi_so_kpi_vattu();

            // Reset form sau khi nhập thành công
            event.target.reset();
        } else {
            // Hiển thị thông báo lỗi chi tiết từ Backend
            alert(ket_qua.error || "Gặp sự cố khi thực hiện nhập kho");
        }
    } catch (err) {
        console.error("❌ Lỗi luồng gửi phiếu nhập kho:", err);
        alert("Không thể kết nối đến máy chủ!");
    }
}

async function nap_danh_sach_nhom_vao_modal() {
    const dataList = document.getElementById('danh-sach-nhom');
    try {
        const res = await fetch('/api/vattu/danh-sach-nhom');
        const dsNhom = await res.json();

        dataList.innerHTML = ''; // Xóa cũ
        dsNhom.forEach(n => {
            if (n.nhom_vat_tu) {
                dataList.innerHTML += `<option value="${n.nhom_vat_tu}">`;
            }
        });
    } catch (err) {
        console.error("Lỗi nạp nhóm:", err);
    }
}

async function nap_goi_y_nhap_kho() {
    const fields = [
        { id: 'goi-y-ma-vt', api: '/api/vattu/goi-y/ma-vt' },
        { id: 'goi-y-nhom-vt', api: '/api/vattu/goi-y/nhom-vt' },
        { id: 'goi-y-ma-kho', api: '/api/kho/goi-y' },
        { id: 'goi-y-ncc-quan-ly', api: '/api/ncc/goi-y' }
    ];

    for (const field of fields) {
        try {
            const res = await fetch(`${field.api}`);
            const data = await res.json();
            const dataList = document.getElementById(field.id);
            dataList.innerHTML = data.map(item => `<option value="${item}">`).join('');
        } catch (err) {
            console.error(`Lỗi nạp gợi ý cho ${field.id}:`, err);
        }
    }
}

async function xu_ly_gui_phieu_xuat_kho(event) {
    // Ngăn chặn hành vi mặc định của form (tránh reload trang)
    event.preventDefault();

    // 1. Thu thập dữ liệu từ các input
    const data = {
        ma_vat_tu: document.getElementById('xuat-ma-vat-tu').value.trim(),
        so_luong_xuat: parseInt(document.getElementById('xuat-so-luong').value),
        ma_khoa_phong: document.getElementById('xuat-khoa-phong').value
    };

    // 2. Kiểm tra dữ liệu sơ bộ
    if (!data.ma_vat_tu || !data.so_luong_xuat || !data.ma_khoa_phong) {
        alert("Vui lòng điền đầy đủ thông tin xuất kho!");
        return;
    }

    // 3. Gửi dữ liệu tới API Backend
    try {
        const res = await fetch('/api/vattu/xuat-kho', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await res.json();

        if (res.ok) {
            alert("Xuất kho thành công!");
            // Đóng modal hoặc reset form sau khi thành công
            document.getElementById('xuat-kho-form').reset();
            // Nếu bạn có hàm đóng modal riêng, hãy gọi ở đây
        } else {
            alert("Lỗi: " + (result.error || "Không thể xuất kho"));
        }
    } catch (err) {
        console.error("Lỗi khi gửi phiếu xuất:", err);
        alert("Không thể kết nối đến máy chủ.");
    }
}

// 1. Biến lưu trữ danh sách vật tư dùng chung cho modal xuất
// Đổi hẳn tên biến để tránh trùng lặp với bất kỳ code cũ nào trong file
let khoDuLieuGoiYXuatthongMinh = [];

async function nap_goi_y_xuat_kho() {
    try {
        const resVt = await fetch('/api/vattu/goi-y-xuat-vattu');
        khoDuLieuGoiYXuatthongMinh = await resVt.json();

        const dlMa = document.getElementById('goi-y-xuat-ma');
        const dlTen = document.getElementById('goi-y-xuat-ten');

        // Làm sạch dữ liệu cũ trước khi nạp mới
        dlMa.innerHTML = '';
        dlTen.innerHTML = '';

        // Dùng vòng lặp tường minh thay vì .map().join('')
        khoDuLieuGoiYXuatthongMinh.forEach(v => {
            const optMa = document.createElement('option');
            optMa.value = v.ma_vat_tu;
            dlMa.appendChild(optMa);

            const optTen = document.createElement('option');
            optTen.value = v.ten_vat_tu;
            dlTen.appendChild(optTen);
        });

        // Nạp khoa phòng
        const resKhoa = await fetch('/api/vattu/danh-sach-khoa');
        const danhSachKhoa = await resKhoa.json();
        const dlKhoa = document.getElementById('goi-y-xuat-khoa');
        dlKhoa.innerHTML = '';

        danhSachKhoa.forEach(k => {
            const optKhoa = document.createElement('option');
            optKhoa.value = k.ma_khoa;
            optKhoa.textContent = k.ten_khoa; // Hiện tên khoa bên cạnh để nhìn
            dlKhoa.appendChild(optKhoa);
        });

    } catch (err) {
        console.error("❌ Lỗi nạp gợi ý:", err);
    }
}

// Xử lý điền chéo thông minh bằng sự kiện 'input'
document.getElementById('xuat-ma-vat-tu').addEventListener('input', function(e) {
    const giaTriNhap = e.target.value.trim();
    // Chỉ tự động điền ô Tên khi giá trị nhập trùng khớp hoàn toàn với một Mã có trong hệ thống
    if (!giaTriNhap) return;

    const trungKhop = khoDuLieuGoiYXuatthongMinh.find(v => v.ma_vat_tu.toLowerCase() === giaTriNhap.toLowerCase());
    if (trungKhop) {
        document.getElementById('xuat-ten-vat-tu').value = trungKhop.ten_vat_tu;
    }
});

document.getElementById('xuat-ten-vat-tu').addEventListener('input', function(e) {
    const giaTriNhap = e.target.value.trim();
    // Chỉ tự động điền ô Mã khi giá trị nhập trùng khớp hoàn toàn với một Tên có trong hệ thống
    if (!giaTriNhap) return;

    const trungKhop = khoDuLieuGoiYXuatthongMinh.find(v => v.ten_vat_tu.toLowerCase() === giaTriNhap.toLowerCase());
    if (trungKhop) {
        document.getElementById('xuat-ma-vat-tu').value = trungKhop.ma_vat_tu;
    }
});

async function tai_du_lieu_dashboard() {
    // Helper function để render nội dung vào container
    const render = (id, data, mapFn, emptyMsg) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = data.length > 0
            ? data.map(mapFn).join('')
            : `<p class="text-gray-500 text-xs italic">${emptyMsg}</p>`;
    };

    try {
        // Gọi song song cả 2 API để tăng tốc độ tải
        const [resCanhBao, resTop] = await Promise.all([
            fetch('/api/vattu/dashboard/canh-bao'),
            fetch('/api/vattu/dashboard/top-xuat')
        ]);

        const canhBao = await resCanhBao.json();
        const topXuat = await resTop.json();

        // Render Cảnh báo (Đã cập nhật logic hiển thị nội dung thông minh từ Backend)
        render('danh-sach-canh-bao', canhBao, v => `
            <div class="p-3 mb-3 bg-red-50/60 dark:bg-red-950/30 border border-red-200 dark:border-red-500/20 rounded-xl text-red-700 dark:text-red-400 text-xs sm:text-sm font-semibold transition-colors duration-300">
                <span class="font-bold text-red-800 dark:text-red-300">● ${v.ten_vat_tu}</span> <br/>
                <span class="text-xs text-red-600 dark:text-red-400 block mt-1 ml-3">- ${v.noi_dung_canh_bao}</span>
            </div>
        `, 'Không có vật tư nào cần chú ý.');

        // Render Top tiêu thụ
        render('danh-sach-top', topXuat, (v, i) => `
            <div class="grid grid-cols-12 items-center px-4 py-3.5 bg-gray-50/50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/30 hover:border-blue-500/50 dark:hover:border-blue-500/50 transition duration-300 mb-2">
                <span class="col-span-1 text-xl font-black text-gray-400 dark:text-slate-500">0${i + 1}</span>
                
                <div class="col-span-5">
                    <p class="text-base font-bold text-gray-900 dark:text-white">${v.ten_vat_tu || 'Chưa cập nhật'}</p>
                    <p class="text-xs text-blue-600 dark:text-blue-400 font-mono mt-0.5">${v.ma_vat_tu}</p>
                </div>
        
                <div class="col-span-3">
                    <span class="px-3 py-1 text-xs rounded-full font-bold bg-gray-200 dark:bg-slate-900 text-gray-700 dark:text-blue-300 border border-gray-300 dark:border-slate-700">
                        ${v.ma_kho || 'CHƯA GÁN KHO'}
                    </span>
                </div>
        
                <div class="col-span-3 text-right">
                    <p class="text-base font-bold text-gray-900 dark:text-white">
                        ${Number(v.tong_xuat).toLocaleString()} <span class="text-[10px] text-gray-500 dark:text-gray-400 font-normal">đv xuất</span>
                    </p>
                    <p class="text-[10px] text-gray-400 dark:text-gray-500 italic mt-0.5">NCC: ${v.nha_cung_cap || 'Khác'}</p>
                </div>
            </div>
        `, 'Không có dữ liệu tiêu thụ.');

    } catch (err) {
        console.error("❌ Lỗi load dashboard:", err);
    }
}

// Gọi hàm ngay khi trang tải xong
document.addEventListener('DOMContentLoaded', () => {
    // 1. Cập nhật ngày tháng ngay khi load
    khoi_tao_badge_thoi_gian();

    // 2. Load dữ liệu từ Database
    tai_du_lieu_dashboard();

    // 3. Tùy chọn: Nếu muốn dữ liệu tự refresh mỗi 1 tiếng (thay vì 10 giây)
    // setInterval(tai_du_lieu_dashboard, 3600000);
});

/**
 * Hàm điều hướng trang đến khu vực Thông báo
 */
function dieu_huong_den_thong_bao() {
    // Đổi ID đích thành 'section-thong-bao' cho phù hợp với ngữ nghĩa
    const khu_vuc_dich = document.getElementById('section-thong-bao');

    if (khu_vuc_dich) {
        khu_vuc_dich.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });

        // Hiệu ứng làm nổi bật khu vực thông báo
        khu_vuc_dich.style.transition = "all 0.5s ease";
        khu_vuc_dich.style.boxShadow = "0 0 0 4px rgba(168, 85, 247, 0.5)";

        setTimeout(() => {
            khu_vuc_dich.style.boxShadow = "none";
        }, 2000);
    } else {
        console.error("Lỗi: Không tìm thấy ID 'section-thong-bao' trong trang HTML.");
    }
}

/**
 * Hàm khởi tạo Badge thời gian đẹp mắt
 * Gọi hàm này 1 lần khi trang tải xong
 */
function khoi_tao_badge_thoi_gian() {
    const el = document.getElementById('thoi-gian-he-thong');
    if (!el) return;

    const hom_nay = new Date();
    // Định dạng ngày
    const day = hom_nay.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });

    // Cập nhật lại HTML với kích thước lớn và cấu trúc đẹp mắt
    el.innerText = day;
}

// =========================================================================
// LOGIC XỬ LÝ MÀN HÌNH XUẤT BÁO CÁO EXCEL (4 SHEETS)
// =========================================================================

function xu_ly_xuat_bao_cao() {
    const modal = document.getElementById('modal-xuat-bao-cao');
    if (modal) modal.classList.remove('hidden');
}

function dong_modal_bao_cao() {
    const modal = document.getElementById('modal-xuat-bao-cao');
    if (modal) modal.classList.add('hidden');
}

async function thuc_thi_xuat_excel(event) {
    event.preventDefault(); // Chặn việc tự động reload trang của Form

    const tuNgay = document.getElementById('bao-cao-tu-ngay').value;
    const denNgay = document.getElementById('bao-cao-den-ngay').value;

    if (new Date(tuNgay) > new Date(denNgay)) {
        alert("Ngày bắt đầu không được lớn hơn ngày kết thúc!");
        return;
    }

    const btnSubmit = document.getElementById('btn-xac-nhan-xuat');
    const textGoc = btnSubmit.innerHTML;

    try {
        // Kích hoạt hiệu ứng loading trên nút
        btnSubmit.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-2"></i> Đang xử lý...`;
        btnSubmit.disabled = true;

        // Gọi API lên máy chủ
        const res = await fetch(`/api/vattu/bao-cao/tong-hop?tuNgay=${tuNgay}&denNgay=${denNgay}`);
        const data = await res.json();

        if (!res.ok) throw new Error(data.error || "Gặp lỗi kết nối");

        // Kiểm tra xem trình duyệt đã nạp thư viện XLSX chưa
        if (typeof XLSX === 'undefined') {
            throw new Error("Không tìm thấy thư viện xuất Excel. Kiểm tra lại thẻ <script>.");
        }

        // Tạo một Workbook (File Excel trắng)
        const wb = XLSX.utils.book_new();

        // 1. Chuẩn bị định dạng dữ liệu cho Bảng Nhập (Bổ sung Tên vật tư, Thành tiền, Kho, Nhà cung cấp)
        const formatDataNhap = data.nhap.map((item, index) => ({
            "STT": index + 1,
            "Mã vật tư": item.ma_vat_tu,
            "Tên vật tư": item.ten_vat_tu,
            "Nhà cung cấp": item.nha_cung_cap,
            "Kho lưu trữ": item.ma_kho,
            "Số lượng nhập": item.so_luong_nhap,
            "Đơn giá (VND)": item.gia_nhap || 0,
            "Thành tiền (VND)": (item.so_luong_nhap * (item.gia_nhap || 0)),
            "Số lô (LOT)": item.so_lo_san_xuat || '',
            "Hạn sử dụng": item.han_su_dung ? new Date(item.han_su_dung).toLocaleDateString('vi-VN') : '',
            "Ngày nhập thực tế": new Date(item.ngay_nhap).toLocaleString('vi-VN')
        }));

        // 2. Chuẩn bị định dạng dữ liệu cho Bảng Xuất (Bổ sung Tên vật tư, Kho xuất)
        const formatDataXuat = data.xuat.map((item, index) => ({
            "STT": index + 1,
            "Mã vật tư": item.ma_vat_tu,
            "Tên vật tư": item.ten_vat_tu,
            "Kho xuất": item.ma_kho,
            "Số lượng xuất": item.so_luong_xuat,
            "Khoa phòng nhận": item.ma_khoa_phong,
            "Ngày xuất thực tế": new Date(item.ngay_xuat).toLocaleString('vi-VN')
        }));

        // 3. Chuẩn bị định dạng cho Bảng Sắp hết hạn (Cảnh báo vàng)
        const formatDataSapHet = data.sapHetHan.map((item, index) => ({
            "STT": index + 1,
            "Mã vật tư": item.ma_vat_tu,
            "Tên vật tư": item.ten_vat_tu || "Chưa cập nhật",
            "Nhà cung cấp": item.nha_cung_cap || "Chưa cập nhật",
            "Kho lưu trữ": item.ma_kho || "Chưa phân kho",
            "Tồn kho hiện tại": item.so_luong_ton,
            "Hạn sử dụng": new Date(item.han_su_dung).toLocaleDateString('vi-VN')
        }));

        // 4. Chuẩn bị định dạng cho Bảng Đã hết hạn (Cảnh báo đỏ)
        const formatDataHetHan = data.hetHan.map((item, index) => ({
            "STT": index + 1,
            "Mã vật tư": item.ma_vat_tu,
            "Tên vật tư": item.ten_vat_tu || "Chưa cập nhật",
            "Nhà cung cấp": item.nha_cung_cap || "Chưa cập nhật",
            "Kho lưu trữ": item.ma_kho || "Chưa phân kho",
            "Tồn kho đóng băng": item.so_luong_ton,
            "Hạn sử dụng": new Date(item.han_su_dung).toLocaleDateString('vi-VN')
        }));

        // Tạo 4 Sheets riêng biệt
        const wsNhap = XLSX.utils.json_to_sheet(formatDataNhap.length ? formatDataNhap : [{"Thông báo": "Không có dữ liệu phát sinh"}]);
        const wsXuat = XLSX.utils.json_to_sheet(formatDataXuat.length ? formatDataXuat : [{"Thông báo": "Không có dữ liệu phát sinh"}]);
        const wsSapHet = XLSX.utils.json_to_sheet(formatDataSapHet.length ? formatDataSapHet : [{"Thông báo": "Không có dữ liệu"}]);
        const wsHetHan = XLSX.utils.json_to_sheet(formatDataHetHan.length ? formatDataHetHan : [{"Thông báo": "Không có dữ liệu"}]);

        // Định dạng độ rộng cột cho đẹp (Tùy chọn)
        const colWidths = [{ wch: 5 }, { wch: 15 }, { wch: 35 }, { wch: 25 }, { wch: 15 }];
        wsNhap['!cols'] = colWidths; wsXuat['!cols'] = colWidths; wsSapHet['!cols'] = colWidths; wsHetHan['!cols'] = colWidths;

        // Đính kèm các Sheets vào file Excel
        XLSX.utils.book_append_sheet(wb, wsNhap, "Dữ liệu Nhập Kho");
        XLSX.utils.book_append_sheet(wb, wsXuat, "Dữ liệu Xuất Kho");
        XLSX.utils.book_append_sheet(wb, wsSapHet, "Cảnh báo - Sắp hết hạn");
        XLSX.utils.book_append_sheet(wb, wsHetHan, "Báo động - Đã hết hạn");

        // Gọi lệnh tạo và tự động tải file xuống máy người dùng
        const fileName = `BaoCao_KhoVatTu_${tuNgay}_den_${denNgay}.xlsx`;
        XLSX.writeFile(wb, fileName);

        // Khôi phục lại giao diện Modal sau khi tải xong
        btnSubmit.innerHTML = textGoc;
        btnSubmit.disabled = false;

        // Kiểm tra xem hàm đóng modal có tồn tại không trước khi gọi
        if (typeof dong_modal_bao_cao === 'function') {
            dong_modal_bao_cao();
        }

    } catch (err) {
        console.error("Lỗi xuất Excel:", err);
        alert("Đã xảy ra sự cố: " + err.message);

        btnSubmit.innerHTML = textGoc;
        btnSubmit.disabled = false;
    }
}
// =========================================================================
// LOGIC ĐỘC LẬP: TẠO NHANH DANH MỤC VẬT TƯ TỪ HEADER
// =========================================================================

function mo_modal_tao_nhanh_vattu() {
    const modal = document.getElementById('modal-tao-nhanh-vattu');
    if(modal) {
        modal.classList.remove('hidden');
        nap_goi_y_nhom_tao_nhanh();
    }
}

function dong_modal_tao_nhanh_vattu() {
    const modal = document.getElementById('modal-tao-nhanh-vattu');
    if(modal) modal.classList.add('hidden');
}

// Nạp danh sách nhóm vào <datalist> của form tạo nhanh
async function nap_goi_y_nhom_tao_nhanh() {
    try {
        const res = await fetch('/api/vattu/danh-sach-nhom');
        const dsNhom = await res.json();
        const datalist = document.getElementById('goi-y-nhom-nhanh');
        if (datalist) {
            datalist.innerHTML = dsNhom.map(n => `<option value="${n.nhom_vat_tu}">`).join('');
        }
    } catch(err) { console.error("Lỗi nạp nhóm vật tư:", err); }
}

async function xu_ly_luu_vattu_nhanh(event) {
    event.preventDefault();

    const btn = document.getElementById('btn-submit-vattu-nhanh');
    const txtGoc = btn.innerHTML;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin mr-2"></i>ĐANG LƯU...`;
    btn.disabled = true;

    // Trỏ vào các ID mới (nhanh-...)
    const data = {
        ma_vat_tu: document.getElementById('nhanh-ma-vt').value.trim(),
        ten_vat_tu: document.getElementById('nhanh-ten-vt').value.trim(),
        nhom_vat_tu: document.getElementById('nhanh-nhom-vt').value.trim() || null,
        don_vi_tinh: document.getElementById('nhanh-dvt').value.trim() || null
    };

    try {
        // GỌI API MỚI (/tao-nhanh)
        const res = await fetch('/api/vattu/tao-nhanh', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            alert("Tạo mã vật tư mới thành công!");
            dong_modal_tao_nhanh_vattu();
            event.target.reset();

            // Cập nhật lại giao diện
            if (typeof dong_bo_danh_sach_vattu === 'function') dong_bo_danh_sach_vattu();
            if (typeof tai_chi_so_kpi_vattu === 'function') tai_chi_so_kpi_vattu();
        } else {
            const loi = await res.text();
            alert("KHÔNG THỂ LƯU: " + loi);
        }
    } catch (e) {
        alert("Lỗi kết nối máy chủ API!");
    } finally {
        btn.innerHTML = txtGoc;
        btn.disabled = false;
    }
}

// =================== XEM CHI TIẾT ===================
async function xem_chi_tiet_vattu(id) {
    try {
        const res = await fetch(`/api/vattu/chi-tiet/${id}`);
        const vt = await res.json();

        // Định dạng ngày HSD nếu có
        let hsd = '—';
        if(vt.han_su_dung) {
            const d = new Date(vt.han_su_dung);
            hsd = `${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
        }

        const html = `
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Mã vật tư</p><p class="font-mono font-bold text-blue-500">${vt.ma_vat_tu}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Tên vật tư</p><p class="font-bold">${vt.ten_vat_tu}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Nhóm</p><p>${vt.nhom_vat_tu || '—'}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Hãng sản xuất</p><p>${vt.hang_san_xuat || '—'}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Giá nhập</p><p class="font-bold text-emerald-500">${Number(vt.gia_nhap || 0).toLocaleString()} đ / ${vt.don_vi_tinh || '—'}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Tồn kho / Tối thiểu</p><p>${vt.so_luong_ton} / ${vt.muc_toi_thieu}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Số LOT</p><p class="font-mono">${vt.so_lo_san_xuat || '—'}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Hạn sử dụng</p><p>${hsd}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Kho lưu trữ</p><p>${vt.ma_kho || '—'}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Nhà cung cấp</p><p>${vt.nha_cung_cap || '—'}</p></div>
            <div class="col-span-2"><p class="text-[10px] text-gray-400 font-bold uppercase">Mã RFID</p><p class="font-mono text-xs">${vt.ma_rfid_chip || '—'}</p></div>
        `;
        document.getElementById('vung-xem-chi-tiet').innerHTML = html;
        document.getElementById('modal-xem-vattu').classList.remove('hidden');
    } catch(err) { alert("Lỗi tải chi tiết!"); }
}

// =================== MỞ FORM SỬA ===================
async function mo_modal_sua_vattu(id) {
    try {
        const res = await fetch(`/api/vattu/chi-tiet/${id}`);
        const vt = await res.json();

        document.getElementById('edit-id').value = vt.id;
        document.getElementById('edit-ma').value = vt.ma_vat_tu;
        document.getElementById('edit-ten').value = vt.ten_vat_tu;
        document.getElementById('edit-nhom').value = vt.nhom_vat_tu || '';
        document.getElementById('edit-dvt').value = vt.don_vi_tinh || '';
        document.getElementById('edit-hang').value = vt.hang_san_xuat || '';
        document.getElementById('edit-gia').value = vt.gia_nhap || 0;
        document.getElementById('edit-ton').value = vt.so_luong_ton || 0;
        document.getElementById('edit-min').value = vt.muc_toi_thieu || 0;
        document.getElementById('edit-kho').value = vt.ma_kho || '';
        document.getElementById('edit-lot').value = vt.so_lo_san_xuat || '';
        document.getElementById('edit-ncc').value = vt.nha_cung_cap || '';
        document.getElementById('edit-rfid').value = vt.ma_rfid_chip || '';

        // Format ngày cho input type="date" (YYYY-MM-DD)
        if(vt.han_su_dung) {
            const d = new Date(vt.han_su_dung);
            document.getElementById('edit-hsd').value = d.toISOString().split('T')[0];
        } else {
            document.getElementById('edit-hsd').value = '';
        }

        document.getElementById('modal-sua-vattu').classList.remove('hidden');
    } catch(err) { alert("Lỗi tải thông tin sửa!"); }
}


// =================== XỬ LÝ LƯU SỬA ===================
async function xu_ly_luu_sua_vattu(event) {
    // Ngăn chặn load lại trang an toàn (tránh lỗi nếu không có event truyền vào)
    if (event && typeof event.preventDefault === 'function') {
        event.preventDefault();
    }

    const idInput = document.getElementById('edit-id');
    if (!idInput || !idInput.value) {
        alert("Không xác định được vật tư cần sửa!");
        return;
    }
    const id = idInput.value;

    // Thu thập dữ liệu
    const data = {
        ten_vat_tu: document.getElementById('edit-ten').value,
        nhom_vat_tu: document.getElementById('edit-nhom').value,
        don_vi_tinh: document.getElementById('edit-dvt').value,
        hang_san_xuat: document.getElementById('edit-hang').value,
        gia_nhap: document.getElementById('edit-gia').value || 0,
        so_luong_ton: document.getElementById('edit-ton').value || 0,
        muc_toi_thieu: document.getElementById('edit-min').value || 0,
        ma_kho: document.getElementById('edit-kho').value,
        so_lot: document.getElementById('edit-lot').value,
        han_su_dung: document.getElementById('edit-hsd').value || null,
        nha_cung_cap: document.getElementById('edit-ncc').value,
        ma_rfid_chip: document.getElementById('edit-rfid').value
    };

    try {
        const res = await fetch(`/api/vattu/sua/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (res.ok) {
            alert("Cập nhật thành công!");

            // Đóng Modal an toàn
            const modal = document.getElementById('modal-sua-vattu');
            if (modal) modal.classList.add('hidden');

            // Đồng bộ lại dữ liệu không gây xung đột nhờ kiểm tra typeof
            if (typeof dong_bo_danh_sach_vattu === 'function') dong_bo_danh_sach_vattu();
            if (typeof dong_bo_danh_sach_tieu_hao === 'function') dong_bo_danh_sach_tieu_hao();
            if (typeof tai_chi_so_kpi_vattu === 'function') tai_chi_so_kpi_vattu();
        } else {
            const loi = await res.text();
            alert("Lỗi server: " + loi);
        }
    } catch(e) {
        alert("Không thể kết nối đến máy chủ API!");
        console.error(e);
    }
}

// =================== HỦY SỐ LƯỢNG LÔ VẬT TƯ ===================
async function xoa_vattu(id_lo, ma_vat_tu, so_lot) {
    // Nếu dòng này là hàng hiển thị không có lô, chặn không cho hủy
    if (!id_lo || id_lo === 'null' || id_lo === 'undefined') {
        alert(`Mã [${ma_vat_tu}] hiện không có lô hàng nào khả dụng để hủy!`);
        return;
    }

    const xacNhan = confirm(`CẢNH BÁO: Bạn có chắc chắn muốn xuất hủy toàn bộ số lượng đang còn của Lô [${so_lot}] thuộc mã [${ma_vat_tu}] về 0 không?`);

    if (xacNhan) {
        try {
            // Gọi API bằng phương thức PUT tới endpoint /huy-lo mới
            const res = await fetch(`/api/vattu/huy-lo/${id_lo}`, {
                method: 'PUT'
            });

            if (res.ok) {
                // Hủy xong thì tự động load lại giao diện
                if (typeof dong_bo_danh_sach_vattu === 'function') dong_bo_danh_sach_vattu();
                if (typeof dong_bo_danh_sach_tieu_hao === 'function') dong_bo_danh_sach_tieu_hao();
                if (typeof tai_chi_so_kpi_vattu === 'function') tai_chi_so_kpi_vattu();
            } else {
                const err = await res.json();
                alert("Lỗi: " + (err.error || "Hệ thống từ chối hủy lô!"));
            }
        } catch(e) {
            alert("Mất kết nối với máy chủ cơ sở dữ liệu!");
            console.error(e);
        }
    }
}

document.getElementById('nhap-ma-vat-tu')?.addEventListener('input', function(e) {
    const maNhap = e.target.value.trim();
    if (!window.danhSachVatTuNhapKho) return;

    // Tìm vật tư khớp với mã vừa chọn
    const vtTrungKhop = window.danhSachVatTuNhapKho.find(v => v.ma_vat_tu === maNhap);

    if (vtTrungKhop) {
        // Tự động điền luôn Giá nhập cũ để thủ kho không phải gõ lại
        if (document.getElementById('nhap-gia-vattu')) {
            document.getElementById('nhap-gia-vattu').value = vtTrungKhop.gia_nhap || 0;
        }
    }
});

document.addEventListener("DOMContentLoaded", () => {
    // Tự động gọt khoảng trắng cho ô nhập mã vật tư khi người dùng nhập xong (click ra ngoài)
    const inputMaVatTu = document.getElementById('nhap-ma-vat-tu');
    if (inputMaVatTu) {
        inputMaVatTu.addEventListener('blur', function(e) {
            e.target.value = e.target.value.trim();
        });
    }

    // Làm tương tự cho ô Số Lô để tránh lỗi tương lai
    const inputSoLo = document.getElementById('nhap-so-lo');
    if (inputSoLo) {
        inputSoLo.addEventListener('blur', function(e) {
            e.target.value = e.target.value.trim();
        });
    }
});
