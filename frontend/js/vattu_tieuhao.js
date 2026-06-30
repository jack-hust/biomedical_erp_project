// ==========================================
// 1. ENGINE PHÂN TRANG (PHẢI ĐẶT Ở ĐẦU FILE)
// ==========================================
const PhanTrangEngine = {
    trangThai: {},

    khoiTao: function(idBang, toanBoDuLieu, hamRenderCallback, soDongMotTrang = 10) {
        this.trangThai[idBang] = {
            duLieu: toanBoDuLieu,
            trangHienTai: 1,
            soDong: soDongMotTrang,
            hamRender: hamRenderCallback
        };
        this.hienThi(idBang);
    },

    chuyenTrang: function(idBang, trangMoi) {
        this.trangThai[idBang].trangHienTai = trangMoi;
        this.hienThi(idBang);
    },

    hienThi: function(idBang) {
        const state = this.trangThai[idBang];
        const tongSoDong = state.duLieu.length;

        const batDau = (state.trangHienTai - 1) * state.soDong;
        const ketThuc = Math.min(batDau + state.soDong, tongSoDong);
        const duLieuTrangNay = state.duLieu.slice(batDau, ketThuc);

        state.hamRender(duLieuTrangNay); // Vẽ bảng

        // Vẽ nút phân trang
        this.veThanhPhanTrang(idBang, batDau, ketThuc, tongSoDong, state.trangHienTai, Math.ceil(tongSoDong / state.soDong));
    },

    veThanhPhanTrang: function(idBang, batDau, ketThuc, tong, trangHienTai, tongTrang) {
        const thongTinEl = document.getElementById(`thong-tin-phan-trang-${idBang}`);
        const nutEl = document.getElementById(`nut-phan-trang-${idBang}`);

        // Nếu không có dữ liệu, xóa sạch nội dung thanh phân trang
        if (tong === 0) {
            thongTinEl.innerHTML = '';
            nutEl.innerHTML = '';
            return;
        }

        thongTinEl.innerHTML = `Hiển thị kết quả từ <span class="font-bold text-gray-700">${batDau + 1}</span> đến <span class="font-bold text-gray-700">${ketThuc}</span> trong tổng số <span class="font-bold text-gray-700">${tong}</span> đối tác/vật tư`;

        let html = `<button onclick="PhanTrangEngine.chuyenTrang('${idBang}', ${trangHienTai - 1})" ${trangHienTai === 1 ? 'disabled' : ''} class="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"><i class="fa-solid fa-chevron-left text-[10px]"></i></button>`;

        for (let i = 1; i <= tongTrang; i++) {
            if (i === trangHienTai) {
                html += `<button aria-current="page" class="relative z-10 inline-flex items-center bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">${i}</button>`;
            } else {
                html += `<button onclick="PhanTrangEngine.chuyenTrang('${idBang}', ${i})" class="relative inline-flex items-center px-3 py-1.5 text-xs font-semibold text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50">${i}</button>`;
            }
        }

        html += `<button onclick="PhanTrangEngine.chuyenTrang('${idBang}', ${trangHienTai + 1})" ${trangHienTai === tongTrang ? 'disabled' : ''} class="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed"><i class="fa-solid fa-chevron-right text-[10px]"></i></button>`;

        nutEl.innerHTML = html;
    }
};

// =========================================================================
// PHÂN HỆ VẬT TƯ TIÊU HAO - FRONTEND LOGIC TRÍCH XUẤT ĐỘC LẬP
// =========================================================================

/**
 * Hàm đồng bộ danh sách vật tư tiêu hao từ Backend và đổ vào bảng HTML
 */
async function dong_bo_danh_sach_tieu_hao() {
    // 1. Lấy giá trị ngày từ input
    const tinhTrangKho = document.getElementById('filter-tinh-trang-kho')?.value || '';
    const ncc = document.getElementById('filter-ncc')?.value.trim() || '';
    const tuNgay = document.getElementById('filter-tu-ngay')?.value || '';
    const denNgay = document.getElementById('filter-den-ngay')?.value || '';
    const trangThai = document.getElementById('filter-trang-thai')?.value || '';

    // 2. Xây dựng URL an toàn (tự động mã hóa tiếng Việt)
    const url = new URL('/api/vattu/danh-sach-tieu-hao', window.location.origin);
    if (tinhTrangKho) url.searchParams.append('tinhTrangKho', tinhTrangKho);
    if (ncc) url.searchParams.append('ncc', ncc);
    if (tuNgay) url.searchParams.append('tuNgay', tuNgay);
    if (denNgay) url.searchParams.append('denNgay', denNgay);
    if (trangThai) url.searchParams.append('trangThai', trangThai);

    try {
        const res = await fetch(url.toString());
        const ds = await res.json();

        const tbody = document.getElementById('bang-vattu-tieu-hao-body');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (ds.length === 0) {
            tbody.innerHTML = `<tr><td colspan="12" class="p-6 text-center italic text-gray-400 dark:text-slate-500">Không có vật tư tiêu hao nào trong kho.</td></tr>`;
            return;
        }

        ds.forEach(vt => {
            // --- LOGIC 1: TÌNH TRẠNG KHO (So sánh Tồn kho với MIN) ---
            let tonKho = parseInt(vt.so_luong_ton) || 0;
            let min = parseInt(vt.muc_toi_thieu) || 0;
            let badgeTinhTrangKho = '<span class="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-0.5 rounded font-bold text-[10px]">Bình thường</span>';

            if (tonKho === 0) {
                badgeTinhTrangKho = `<span class="bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-400 px-2 py-0.5 rounded font-bold text-[10px]">Hết hàng</span>`;
            } else if (tonKho <= min) {
                badgeTinhTrangKho = `<span class="bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-400 px-2 py-0.5 rounded font-bold text-[10px]">Dưới định mức</span>`;
            }

            // --- LOGIC 2: TRẠNG THÁI HẠN SỬ DỤNG ---
            let textHan = '—';
            let badgeTrangThai = '<span class="bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400 px-2 py-0.5 rounded font-bold text-[10px]">Chưa có dữ liệu</span>';

            if (vt.han_su_dung) {
                const d = new Date(vt.han_su_dung);
                textHan = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

                const homNay = new Date(); homNay.setHours(0,0,0,0);
                const ngayHetHan = new Date(d); ngayHetHan.setHours(0,0,0,0);
                const soNgayConLai = Math.ceil((ngayHetHan - homNay) / (1000 * 60 * 60 * 24));

                if (soNgayConLai < 0) {
                    badgeTrangThai = `<span class="bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400 px-2 py-0.5 rounded font-bold text-[10px]">Hết hạn</span>`;
                } else if (soNgayConLai <= 30) {
                    badgeTrangThai = `<span class="bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-0.5 rounded font-bold text-[10px]">Sắp hết</span>`;
                } else {
                    badgeTrangThai = `<span class="bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 px-2 py-0.5 rounded font-bold text-[10px]">An toàn</span>`;
                }
            }

            // --- RENDER GIAO DIỆN ---
            tbody.innerHTML += `
                <tr class="hover:bg-gray-50/50 dark:hover:bg-slate-800/40 border-b border-gray-100 dark:border-slate-700/50 transition">
                    <td class="p-3 text-blue-600 dark:text-blue-400 font-mono font-bold">${vt.ma_vat_tu}</td>
                    <td class="p-3 font-bold text-gray-900 dark:text-white">${vt.ten_vat_tu}</td>
                    <td class="p-3 text-gray-600 dark:text-slate-300">${vt.nhom_vat_tu || '—'}</td>
                    <td class="p-3 font-mono text-gray-600 dark:text-slate-300">${vt.so_lo_san_xuat || '—'}</td>
                    <td class="p-3 text-xs text-gray-700 dark:text-slate-300">${textHan}</td>
                    <td class="p-3 text-gray-600 dark:text-slate-300">${vt.nha_cung_cap || '—'}</td>
                    <td class="p-3 font-bold text-gray-900 dark:text-white">${tonKho}</td>
                    <td class="p-3 text-gray-400">${min}</td>
                    <td class="p-3 text-center">${badgeTinhTrangKho}</td>
                    <td class="p-3 font-mono text-[10px] text-gray-400">${vt.ma_rfid_chip || '—'}</td>
                    <td class="p-3 text-center">${badgeTrangThai}</td>
                 
                    <td class="p-3 text-right">
                        <div class="flex items-center justify-end space-x-3 text-sm">
                            <button onclick="xem_chi_tiet_vattu(${vt.id})" class="text-blue-500 hover:text-blue-700 transition cursor-pointer" title="Xem chi tiết">
                                <i class="fa-solid fa-eye text-base"></i>
                            </button>
                            <button onclick="mo_modal_sua_vattu(${vt.id})" class="text-amber-500 hover:text-amber-700 transition cursor-pointer" title="Sửa thông tin">
                                <i class="fa-solid fa-pen-to-square text-base"></i>
                            </button>
                            <button onclick="xoa_vattu('${vt.id_lo}', '${vt.ma_vat_tu}', '${vt.so_lo_san_xuat}')" class="text-red-500 hover:text-red-700 transition cursor-pointer" title="Xóa vật tư">
                                <i class="fa-solid fa-trash-can text-base"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        });
        PhanTrangEngine.khoiTao('tieu-hao', ds, render_html_bang_tieu_hao, 10);

    } catch (loi) {
        console.error('Lỗi khi tải danh sách vật tư tiêu hao:', loi);
    }
}

/**
 * Thao tác: Xem chi tiết vật tư tiêu hao
 */
async function xem_chi_tiet_tieu_hao(id) {
    try {
        const res = await fetch(`/api/vattu/chi-tiet/${id}`);
        if (!res.ok) throw new Error("Mất kết nối dữ liệu hồ sơ vật tư");
        const vt = await res.json();

        let hsd = '—';
        if (vt.han_su_dung) {
            const d = new Date(vt.han_su_dung);
            hsd = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
        }

        const html = `
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Mã vật tư</p><p class="font-mono font-bold text-blue-500">${vt.ma_vat_tu}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Tên vật tư</p><p class="font-bold text-gray-900 dark:text-white">${vt.ten_vat_tu}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Nhóm</p><p class="text-gray-900 dark:text-white">${vt.nhom_vat_tu || '—'}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Hãng sản xuất</p><p class="text-gray-900 dark:text-white">${vt.hang_san_xuat || '—'}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Giá nhập</p><p class="font-bold text-emerald-500">${Number(vt.gia_nhap || 0).toLocaleString()} đ / ${vt.don_vi_tinh || '—'}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Tồn kho / Mức tối thiểu</p><p class="text-gray-900 dark:text-white">${vt.so_luong_ton} / ${vt.muc_toi_thieu}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Số LOT</p><p class="font-mono text-gray-900 dark:text-white">${vt.so_lo_san_xuat || '—'}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Hạn sử dụng</p><p class="text-gray-900 dark:text-white">${hsd}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Kho lưu trữ</p><p class="text-gray-900 dark:text-white">${vt.ma_kho || '—'}</p></div>
            <div><p class="text-[10px] text-gray-400 font-bold uppercase">Nhà cung cấp</p><p class="text-gray-900 dark:text-white">${vt.nha_cung_cap || '—'}</p></div>
            <div class="col-span-2"><p class="text-[10px] text-gray-400 font-bold uppercase">Mã RFID / Chip</p><p class="font-mono text-xs text-gray-900 dark:text-white">${vt.ma_rfid_chip || '—'}</p></div>
        `;

        document.getElementById('vung-xem-chi-tiet').innerHTML = html;
        document.getElementById('modal-xem-vattu').classList.remove('hidden');
    } catch (err) {
        console.error("Lỗi khi tải thông tin hồ sơ:", err);
        alert("Không thể hiển thị chi tiết vật tư tiêu hao.");
    }
}

/**
 * Thao tác: Kích hoạt mở cấu trúc chỉnh sửa sửa vật tư tiêu hao
 */
/**
 * Thao tác: Kích hoạt mở cấu trúc chỉnh sửa vật tư tiêu hao
 * Đã tối ưu hóa việc kiểm tra sự tồn tại của phần tử HTML trước khi gán giá trị
 */
async function mo_modal_sua_tieu_hao(id) {
    try {
        const res = await fetch(`/api/vattu/chi-tiet/${id}`);
        if (!res.ok) throw new Error("Không thể tải thông tin vật tư.");
        const vt = await res.json();

        // Danh sách các ID cần map dữ liệu
        const mapping = {
            'edit-id': vt.id,
            'edit-ma': vt.ma_vat_tu,
            'edit-ten': vt.ten_vat_tu,
            'edit-nhom': vt.nhom_vat_tu || '',
            'edit-dvt': vt.don_vi_tinh || '',
            'edit-hang': vt.hang_san_xuat || '',
            'edit-gia': vt.gia_nhap || 0,
            'edit-ton': vt.so_luong_ton || 0,
            'edit-min': vt.muc_toi_thieu || 0,
            'edit-kho': vt.ma_kho || '',
            'edit-lot': vt.so_lo_san_xuat || '',
            'edit-ncc': vt.nha_cung_cap || '',
            'edit-rfid': vt.ma_rfid_chip || ''
        };

        // Tự động gán giá trị cho các input dựa trên mapping
        for (const [id, value] of Object.entries(mapping)) {
            const el = document.getElementById(id);
            if (el) el.value = value;
        }

        // Xử lý riêng cho ngày tháng (tránh lỗi định dạng)
        const inputHsd = document.getElementById('edit-hsd');
        if (inputHsd) {
            if (vt.han_su_dung) {
                const d = new Date(vt.han_su_dung);
                // Kiểm tra xem date có hợp lệ không trước khi split
                inputHsd.value = !isNaN(d) ? d.toISOString().split('T')[0] : '';
            } else {
                inputHsd.value = '';
            }
        }

        // Hiển thị modal
        const modal = document.getElementById('modal-sua-vattu');
        if (modal) {
            modal.classList.remove('hidden');
        } else {
            console.error("Không tìm thấy phần tử modal-sua-vattu");
        }
    } catch (err) {
        console.error("Lỗi trích xuất thông tin:", err);
        alert("Lỗi: " + err.message);
    }
}
/**
 * Thao tác: Xóa bỏ bản ghi vật tư tiêu hao khỏi cơ sở dữ liệu
 */
/**
 * Thao tác: Xóa bản ghi vật tư tiêu hao
 * Đã tối ưu hóa việc đồng bộ lại bảng dữ liệu sau khi xóa
 */
async function xoa_vattu_tieu_hao(id, maVatTu) {
    // 1. Xác nhận người dùng trước khi thực thi
    const xacNhan = confirm(`CẢNH BÁO: Bạn có chắc chắn muốn xóa vĩnh viễn vật tư [${maVatTu}] không?\nHành động này không thể hoàn tác!`);

    if (!xacNhan) return; // Dừng lại nếu người dùng nhấn Hủy

    try {
        // 2. Gọi API xóa từ Backend
        const res = await fetch(`/api/vattu/xoa/${id}`, {
            method: 'DELETE'
        });

        if (res.ok) {
            // 3. Thông báo thành công
            console.log(`Đã xóa thành công mã vật tư: ${maVatTu}`);

            // 4. Đồng bộ lại bảng tiêu hao ngay lập tức
            // Chúng ta ưu tiên gọi hàm này vì đang đứng ở tab tiêu hao
            if (typeof dong_bo_danh_sach_tieu_hao === 'function') {
                dong_bo_danh_sach_tieu_hao();
            }

            // 5. Cập nhật các bảng khác nếu có (hàm kiểm tra an toàn)
            if (typeof dong_bo_danh_sach_vattu === 'function') dong_bo_danh_sach_vattu();
            if (typeof tai_chi_so_kpi_vattu === 'function') tai_chi_so_kpi_vattu();

        } else {
            // Xử lý khi server phản hồi lỗi
            const errData = await res.json().catch(() => ({ error: "Lỗi không xác định" }));
            alert("Không thể xóa vật tư: " + (errData.error || "Máy chủ từ chối yêu cầu"));
        }
    } catch (err) {
        // Xử lý lỗi kết nối
        console.error("Lỗi kết nối xóa vật tư:", err);
        alert("Lỗi kết nối máy chủ, vui lòng thử lại sau!");
    }
}
/**
 * Thao tác: Gửi dữ liệu cập nhật từ Form Sửa về Backend
 * Hàm này được kích hoạt khi nhấn nút "Lưu thay đổi" trong Modal Sửa
 */
async function xu_ly_luu_sua_tieu_hao() {
    // 1. Lấy ID vật tư từ input ẩn
    const id = document.getElementById('edit-id').value;
    if (!id) {
        alert("Không xác định được vật tư cần sửa!");
        return;
    }

    // 2. Thu thập dữ liệu từ các input trong form
    // Đảm bảo các ID này khớp với các thẻ <input> trong Modal Sửa của bạn
    const data = {
        ma_vat_tu: document.getElementById('edit-ma').value,
        ten_vat_tu: document.getElementById('edit-ten').value,
        nhom_vat_tu: document.getElementById('edit-nhom').value,
        don_vi_tinh: document.getElementById('edit-dvt').value,
        hang_san_xuat: document.getElementById('edit-hang').value,
        gia_nhap: parseFloat(document.getElementById('edit-gia').value) || 0,
        so_luong_ton: parseInt(document.getElementById('edit-ton').value) || 0,
        muc_toi_thieu: parseInt(document.getElementById('edit-min').value) || 0,
        ma_kho: document.getElementById('edit-kho').value,
        so_lo_san_xuat: document.getElementById('edit-lot').value,
        han_su_dung: document.getElementById('edit-hsd').value || null,
        nha_cung_cap: document.getElementById('edit-ncc').value,
        ma_rfid_chip: document.getElementById('edit-rfid').value
    };

    try {
        // 3. Gửi yêu cầu PUT tới Backend
        const res = await fetch(`/api/vattu/sua/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const ketQua = await res.json();

        if (res.ok) {
            alert("Cập nhật vật tư tiêu hao thành công!");

            // 4. Đóng Modal sau khi lưu thành công
            const modal = document.getElementById('modal-sua-vattu');
            if (modal) modal.classList.add('hidden');

            // 5. Cập nhật lại danh sách bảng mà không cần tải lại trang
            dong_bo_danh_sach_tieu_hao();

            // (Tuỳ chọn) Nếu bạn có hàm cập nhật KPI tổng, hãy gọi ở đây
            // if (typeof tai_chi_so_kpi_vattu === 'function') tai_chi_so_kpi_vattu();
        } else {
            alert("Lỗi cập nhật: " + (ketQua.error || "Không xác định"));
        }
    } catch (err) {
        console.error("Lỗi kết nối API lưu sửa:", err);
        alert("Không thể kết nối đến máy chủ để lưu dữ liệu!");
    }
}

async function tai_kpi_tieu_hao() {
    try {
        const res = await fetch('/api/vattu/thong-ke/kpi-tieu-hao');
        if (!res.ok) throw new Error("Lỗi tải KPI");
        const data = await res.json();

        // Chỉ cập nhật giá trị số, không đụng vào class màu sắc của thẻ h3
        document.getElementById('kpi-tong').innerHTML =
            `${parseInt(data.tong_vattu || 0).toLocaleString()} <span class="text-sm font-bold text-gray-400">SKU</span>`;

        document.getElementById('kpi-sap-het').innerHTML =
            `${parseInt(data.sap_het_han || 0).toLocaleString()} <span class="text-sm font-bold text-gray-400">SKU</span>`;

        document.getElementById('kpi-ton-thap').innerHTML =
            `${parseInt(data.ton_kho_thap || 0).toLocaleString()} <span class="text-sm font-bold text-gray-400">SKU</span>`;

        document.getElementById('kpi-het-han').innerHTML =
            `${parseInt(data.da_het_han || 0).toLocaleString()} <span class="text-sm font-bold text-gray-400">SKU</span>`;

        document.getElementById('kpi-kiem-soat').innerHTML =
            `${parseInt(data.lo_kiem_soat || 0).toLocaleString()} <span class="text-sm font-bold text-gray-400">SKU</span>`;

    } catch (err) {
        console.error("Lỗi nạp KPI:", err);
    }
}

// Gọi hàm ngay khi trang web tải xong
document.addEventListener("DOMContentLoaded", () => {
    tai_kpi_tieu_hao();
});

let danhSachNccGoiY = [];

async function nap_du_lieu_goi_y() {
    try {
        const resNcc = await fetch(`/api/vattu/goi-y/ncc`);
        if (resNcc.ok) {
            danhSachNccGoiY = await resNcc.json();
        }
    } catch (err) {
        console.error("Lỗi nạp danh sách NCC:", err);
    }
}

function autocomplete_ncc(val) {
    const popup = document.getElementById('popup-goi-y-ncc');
    if (!popup) return;

    const keyword = (val || '').trim().toLowerCase();
    const matches = danhSachNccGoiY.filter(item => item.toLowerCase().includes(keyword));

    if (matches.length === 0) {
        popup.innerHTML = `<div class="p-3 text-gray-400 italic text-center">Không tìm thấy NCC</div>`;
    } else {
        popup.innerHTML = `<div onclick="chon_ncc_goi_y('')" class="p-2.5 hover:bg-gray-100 dark:hover:bg-slate-700/60 font-bold text-blue-600 dark:text-blue-400 cursor-pointer">-- Tất cả nhà cung cấp --</div>` +
            matches.map(item => `
                <div onclick="chon_ncc_goi_y('${item.replace(/'/g, "\\'")}')" class="p-2.5 hover:bg-gray-100 dark:hover:bg-slate-700/60 text-gray-800 dark:text-slate-200 font-bold cursor-pointer transition">
                    ${item}
                </div>
            `).join('');
    }
    popup.classList.remove('hidden');
}

function chon_ncc_goi_y(val) {
    const input = document.getElementById('filter-ncc');
    const popup = document.getElementById('popup-goi-y-ncc');
    if (input) input.value = val;
    if (popup) popup.classList.add('hidden');
    dong_bo_danh_sach_tieu_hao();
}

document.addEventListener('click', (e) => {
    const input = document.getElementById('filter-ncc');
    const popup = document.getElementById('popup-goi-y-ncc');
    if (popup && input && !input.parentElement.contains(e.target)) {
        popup.classList.add('hidden');
    }
});

// Gọi hàm khi trang load
document.addEventListener("DOMContentLoaded", () => {
    nap_du_lieu_goi_y();
});

function dat_lai_bo_loc() {
    // 1. Chỉ đích danh các ID thuộc bộ lọc của tab Tiêu hao để tránh reset nhầm các tab/modal khác
    const cacTruongLoc = [
        'filter-tinh-trang-kho',
        'filter-ncc',
        'filter-tu-ngay',
        'filter-den-ngay',
        'filter-fefo'
    ];

    // Lặp qua từng ID và làm sạch dữ liệu
    cacTruongLoc.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            if (el.tagName === 'SELECT') {
                el.selectedIndex = 0; // Đưa Select về lựa chọn đầu tiên (Tất cả)
            } else {
                el.value = ''; // Xóa trắng Input (text, date)
            }
        }
    });

    // 2. Gọi lại hàm tải danh sách để làm mới bảng (lúc này các tham số lọc đều đã rỗng)
    dong_bo_danh_sach_tieu_hao();

    console.log("🔄 Đã đặt lại bộ lọc tiêu hao về trạng thái ban đầu.");
}


function render_html_bang_tieu_hao(duLieuDaCat) {
    const tbody = document.getElementById('bang-vattu-tieu-hao-body');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (duLieuDaCat.length === 0) {
        tbody.innerHTML = `<tr><td colspan="12" class="p-6 text-center italic text-gray-400 dark:text-slate-500">Không có dữ liệu phù hợp.</td></tr>`;
        return;
    }

    duLieuDaCat.forEach(vt => {
        // --- SỬA Ở ĐÂY: Bắt đúng 2 tên biến mới từ Backend truyền xuống ---
        let tong_ton_kho = parseInt(vt.tong_ton_kho) || 0; // Tổng kho dùng để xét cảnh báo (Màu sắc)
        let ton_kho_lo = parseInt(vt.ton_kho_lo) || 0;     // Tồn kho của riêng Lô này (Hiển thị ra cột)
        let min = parseInt(vt.muc_toi_thieu) || 0;

        // --- LOGIC 1: TÌNH TRẠNG KHO (Dùng tong_ton_kho để đánh giá) ---
        let badgeTinhTrangKho = '<span class="bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold text-[10px]">Bình thường</span>';

        if (tong_ton_kho === 0) {
            badgeTinhTrangKho = `<span class="bg-red-100 text-red-700 px-2 py-0.5 rounded font-bold text-[10px]">Hết hàng</span>`;
        } else if (tong_ton_kho <= min) {
            badgeTinhTrangKho = `<span class="bg-amber-100 text-amber-700 px-2 py-0.5 rounded font-bold text-[10px]">Dưới định mức</span>`;
        }

        // --- LOGIC 2: TRẠNG THÁI HẠN SỬ DỤNG ---
        let textHan = '—';
        let badgeTrangThai = '<span class="bg-gray-100 text-gray-500 px-2 py-0.5 rounded font-bold text-[10px]">Chưa có dữ liệu</span>';

        if (vt.han_su_dung) {
            const d = new Date(vt.han_su_dung);
            textHan = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

            const homNay = new Date(); homNay.setHours(0,0,0,0);
            const ngayHetHan = new Date(d); ngayHetHan.setHours(0,0,0,0);
            const soNgayConLai = Math.ceil((ngayHetHan - homNay) / (1000 * 60 * 60 * 24));

            if (soNgayConLai < 0) {
                badgeTrangThai = `<span class="bg-red-50 text-red-600 px-2 py-0.5 rounded font-bold text-[10px]">Hết hạn</span>`;
            } else if (soNgayConLai <= 30) {
                badgeTrangThai = `<span class="bg-amber-50 text-amber-600 px-2 py-0.5 rounded font-bold text-[10px]">Sắp hết</span>`;
            } else {
                badgeTrangThai = `<span class="bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded font-bold text-[10px]">An toàn</span>`;
            }
        }

        // --- BƠM HTML VÀO TABLE (Thay thế biến in ra màn hình) ---
        tbody.innerHTML += `
            <tr class="hover:bg-gray-50/50 border-b border-gray-100 transition">
                <td class="p-3 text-blue-600 font-mono font-bold">${vt.ma_vat_tu}</td>
                <td class="p-3 font-bold text-gray-900">${vt.ten_vat_tu}</td>
                <td class="p-3 text-gray-600">${vt.nhom_vat_tu || '—'}</td>
                <td class="p-3 font-mono text-gray-600">${vt.so_lo_san_xuat || '—'}</td>
                <td class="p-3 text-xs text-gray-700">${textHan}</td>
                <td class="p-3 text-gray-600">${vt.nha_cung_cap || '—'}</td>
                
                <td class="p-3 font-bold text-gray-900">${ton_kho_lo}</td> 
                
                <td class="p-3 text-gray-400">${min}</td>
                <td class="p-3 text-center">${badgeTinhTrangKho}</td>
                <td class="p-3 font-mono text-[10px] text-gray-400">${vt.ma_rfid_chip || '—'}</td>
                <td class="p-3 text-center">${badgeTrangThai}</td>
                <td class="p-3 text-right">
                    <div class="flex items-center justify-end space-x-3 text-sm">
                        <button onclick="xem_chi_tiet_vattu(${vt.id})" class="text-blue-500 hover:text-blue-700 transition cursor-pointer"><i class="fa-solid fa-eye"></i></button>
                        <button onclick="mo_modal_sua_vattu(${vt.id})" class="text-amber-500 hover:text-amber-700 transition cursor-pointer"><i class="fa-solid fa-pen-to-square"></i></button>
                        
                        <button onclick="xoa_vattu('${vt.id_lo}', '${vt.ma_vat_tu}', '${vt.so_lo_san_xuat}')" class="text-red-500 hover:text-red-700 transition cursor-pointer"><i class="fa-solid fa-trash-can"></i></button>
                    </div>
                </td>
            </tr>
        `;
    });
}


function dat_lai_bo_loc_tieu_hao() {
    const cacTruongLoc = ['filter-ncc', 'filter-tu-ngay', 'filter-den-ngay', 'filter-tinh-trang-kho', 'filter-trang-thai'];
    cacTruongLoc.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.tagName === 'SELECT' ? el.selectedIndex = 0 : el.value = '';
        }
    });
    dong_bo_danh_sach_tieu_hao();
}
document.addEventListener("DOMContentLoaded", () => {
    dong_bo_danh_sach_tieu_hao();
    tai_kpi_tieu_hao(); // Hàm cập nhật thẻ số liệu ở trên cùng
});