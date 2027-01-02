// © 2026 HaoHao – Bản quyền thuộc Phan Thanh Nhật (0366.159.790). Mọi quyền được bảo lưu.
// 🏗️ V1.2.5: trang CÔNG TRÌNH (SITE BRAIN – bộ não thứ hai của Chỉ huy trưởng) trong Tab mới.
//   9 mục: Tổng quan (7 câu hỏi của CHT) · Tiến độ (+ biểu đồ ngang) · Công việc · Nhật ký thi công (+ ảnh, chép báo cáo ngày)
//          · Nhân lực (tổ đội, bảng công) · Vật tư (đề xuất, nhập xuất, tồn) · Chi phí (dự toán, chi, thu, công nợ, dòng tiền)
//          · Vấn đề & phê duyệt · Hồ sơ (cây thư mục chuẩn 00–99 trên máy, lệnh tạo thư mục)
//   Việc / vấn đề bấm 🔔 → đưa sang Todo HaoHao để nhắc (tick 2 bên tự khớp).
//   Lưu chrome.storage.local['siteBrain'] (tách riêng, không đụng trang Dự án).
(() => {
  const root = document.getElementById('site'); if (!root) return;
  const KEY = 'siteBrain';
  let data = { sites: [], cur: null }, todos = [], tab = 'dash', ready = false, lastSaved = '', pend = null, dirty = false, recent = [];   // recent: các bản chính trang này vừa ghi – sự kiện đổi kho đến muộn của chúng thì bỏ qua
  const flt = { task: 'open', issue: 'open' };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const $ = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const ymd = d => { const z = new Date(d); z.setMinutes(z.getMinutes() - z.getTimezoneOffset()); return z.toISOString().slice(0, 10); };
  const today = () => ymd(new Date());
  const addD = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const days = (a, b) => Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 864e5);
  const fd = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + (s.slice(0, 4) !== today().slice(0, 4) ? '/' + s.slice(2, 4) : '') : '';
  const fdFull = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
  const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/\./g, '').replace(/,/g, '.').replace(/[^\d.-]/g, '')); return isNaN(n) ? 0 : n; };
  const money = n => Math.round(n || 0).toLocaleString('vi-VN');
  const short = n => { const a = Math.abs(n), s = n < 0 ? '−' : ''; return a >= 1e9 ? s + (a / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ' : a >= 1e6 ? s + (a / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr' : s + money(a) + ' ₫'; };
  const esc = t => String(t == null ? '' : t);
  const site = () => data.sites.find(s => s.id === data.cur) || null;
  const editing = () => { const a = document.activeElement; return a && root.contains(a) && (a.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(a.tagName)); };

  // ---------- lưu ----------
  const RO = !!window.SB_RO, WEB = !!window.SB_WEB;
  const GUEST = window.SB_GUEST || null;   // 👥 V1.6.0: người được chia sẻ (Gmail khác) – chỉ thấy Kế hoạch + Báo cáo của 1 công trình, nhập được
  const GTABS = ['plan', 'crew', 'mat', 'rep', 'qa', 'info', 'mb'];   // V1.7.5: người được chia sẻ thấy Tiến độ · Nhân lực · Vật tư · Báo cáo · QA/QC Shop (không Kế hoạch)   // WEB = trang điện thoại đã đăng nhập Google (sửa được)
  const GL = () => !!GUEST && !(data && data.sites && data.sites[0] && data.sites[0].gRole === 'f');   // V2.0.2: người được chia sẻ quyền Thành viên (Toàn quyền 'f' = như chủ)
  const SB_API = window.SB_API || 'https://haohao-gia.nhatphan79.workers.dev';
  const photoSrc = s => /^p_[a-f0-9]{32}$/.test(s) ? SB_API + '/sbp/' + s : s;
  let syncT = 0; const syncSoon = () => { if (RO) return; clearTimeout(syncT); syncT = setTimeout(() => { if (WEB) window.SB_SYNC_SOON && window.SB_SYNC_SOON(); else chrome.runtime.sendMessage({ type: 'sb-sync-now' }).catch(() => {}); }, 1500); };   // V1.2.7: bản xem trên điện thoại (haohaostore.com/cong-trinh) – chỉ xem
  let gIds = null; const gTag = () => { if (!GUEST) return; const S = data.sites[0]; if (!S) return;   // 👥 dòng người được chia sẻ thêm mới → ghi tên người nhập (gx)
    const all = ['tasks', 'issues', 'mats', 'logs'].flatMap(k => Array.isArray(S[k]) ? S[k] : []);
    if (!gIds) { gIds = new Set(all.map(x => x.id)); return; } all.forEach(x => { if (!gIds.has(x.id) && !x.gx) x.gx = GUEST.email; }); };
  const save = () => { if (RO) return Promise.resolve(); gTag(); pend = null; lastSaved = JSON.stringify(data);   // V1.5.8: lưu bản đang sửa thì bỏ bản chờ cũ (không để bản cũ đè lên lúc rời ô)
    ; recent.push(lastSaved); if (recent.length > 8) recent.shift(); pushSoon(); syncSoon(); return chrome.storage.local.set({ [KEY]: data }).catch(e => toast('⚠ Chưa lưu được: ' + (e && e.message || e))); };
  let st = 0; const saveSoon = () => { clearTimeout(st); st = setTimeout(save, 400); };
  const saveTodos = () => chrome.storage.local.set({ todos }).catch(() => {});
  const toast = t => { let el = root.querySelector('.sb-toast'); if (!el) { el = $('div', 'sb-toast'); el.setAttribute('role', 'status'); root.append(el); } el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3200); };

  // ---------- danh mục ----------
  // V1.4.2: cây thư mục chuẩn 2 cấp (00–11, 99) – mỗi loại hồ sơ đúng 1 chỗ (thư mục chính → thư mục con)
  const FTREE = [["00_QUAN_LY_CHUNG", ["01_THONG_TIN_DU_AN", "02_TO_CHUC_DANH_BA", "03_KE_HOACH_QUAN_LY"]], ["01_HOP_DONG_PHAP_LY", ["01_HD_CHU_DAU_TU", "02_HD_THAU_PHU_NCC", "03_GIAY_PHEP", "04_BAO_LANH_BAO_HIEM"]], ["02_CONG_VAN_BIEN_BAN", ["01_CONG_VAN_DEN", "02_CONG_VAN_DI", "03_BIEN_BAN_HOP"]], ["03_THIET_KE_SHOP", ["01_BAN_VE_THI_CONG_CDT", "02_SHOP_TRINH", "03_SHOP_DA_DUYET", "04_RFI_THAY_DOI_TK"]], ["04_TIEN_DO", ["01_TIEN_DO_TONG", "02_KE_HOACH_TUAN_THANG", "03_THUC_TE_BU_TIEN_DO"]], ["05_HIEN_TRUONG", ["01_NHAT_KY_THI_CONG", "02_BIEN_PHAP_THI_CONG", "03_HINH_ANH", "04_MAY_MOC"]], ["06_CHAT_LUONG_QAQC", ["01_ITP_CHECKLIST", "02_TRINH_DUYET_VAT_LIEU", "03_CO_CQ_THI_NGHIEM", "04_NT_CONG_VIEC", "05_NT_GIAI_DOAN", "06_NCR_KHAC_PHUC"]], ["07_AN_TOAN_MOI_TRUONG", ["01_KE_HOACH_ATLD", "02_HUAN_LUYEN_THE_AT", "03_KIEM_DINH_THIET_BI", "04_KIEM_TRA_SU_CO"]], ["08_QS_THANH_TOAN", ["01_DU_TOAN_BOQ", "02_PHAT_SINH", "03_TT_CHU_DAU_TU", "04_TT_THAU_PHU_NCC", "05_DONG_TIEN_CONG_NO"]], ["09_VAT_TU_NHAN_LUC", ["01_KE_HOACH_CUNG_UNG", "02_BAO_GIA_DAT_HANG", "03_NHAP_XUAT_KHO", "04_NHAN_LUC_CHAM_CONG"]], ["10_BAO_CAO", ["01_NGAY", "02_TUAN", "03_THANG"]], ["11_HOAN_CONG_BAN_GIAO", ["01_BAN_VE_HOAN_CONG", "02_NT_HOAN_THANH", "03_HO_SO_BAN_GIAO_HDSD", "04_BAO_HANH"]], ["99_LUU_TRU", []]];
  const FOLDERS = FTREE.map(x => x[0]), FPATHS = FTREE.flatMap(([k, v]) => v.length ? v.map(c => k + '\\' + c) : [k]);
  const fNice = f => f.slice(3).replace(/_/g, ' ').toLowerCase().replace(/\b(qa|qc|qaqc|atld|qs|rfi|ncr|itp|co cq|boq|ncc|hd|nt|tt|cdt|tk|hdsd|at)\b/g, m => m.toUpperCase().replace(" ", "-"));
  const PRI = [['cao', '🔴 Cao'], ['tb', '🟡 Vừa'], ['thap', '⚪ Thấp']];
  // V1.3.2: bộ phận / hạng mục giao việc
  // V1.3.3: danh sách bộ phận anh tự thêm / đổi tên / xoá (data.cats = [{ id, name, c }], dùng chung mọi công trình, đồng bộ theo tài khoản)
  const CATS0 = [{ id: 'qs', name: 'QS', c: '#2F6FD8' }, { id: 'qaqc', name: 'QA/QC', c: '#2E8B57' }, { id: 'shop', name: 'Shopdrawing', c: '#8B5CF6' }, { id: 'ht', name: 'Hiện trường', c: '#E08A00' }, { id: 'cdt', name: 'Chủ đầu tư', c: '#DB2777' }];
  const CAT_PAL = ['#0D9488', '#B45309', '#64748B', '#DC2626', '#7C3AED', '#0284C7', '#65A30D', '#C026D3', '#EA580C', '#475569'];
  const catArr = () => Array.isArray(data.cats) && data.cats.length ? data.cats : CATS0;
  const catList = () => catArr().map(c => [c.id, c.name]);
  const catDef = () => (catArr().find(c => c.id === 'ht') || catArr()[0]).id;
  const catOf = t => catArr().some(c => c.id === t.cat) ? t.cat : catDef();
  const catName = id => (catArr().find(c => c.id === id) || catArr().find(c => c.id === catDef()) || {}).name || 'Khác';
  const catColor = id => (catArr().find(c => c.id === id) || {}).c || '#6B7280';
  const catTag = c => { const id = catArr().some(x => x.id === c) ? c : catDef(), t = $('span', 'sb-cat', catName(id)); t.style.setProperty('--c', catColor(id)); return t; };
  const NEWCAT = '__new';
  function addCat(done) {   // ＋ thêm bộ phận mới
    const o = { name: '' };
    dialog('＋ Thêm bộ phận / hạng mục', b => {
      const i = field(o, { k: 'name', lb: 'Tên bộ phận', t: 'text', ph: 'vd: MEP, An toàn, Kế toán, Thầu phụ…', rr: false, ns: true });
      b.append(lab('Tên bộ phận', i, true), $('p', 'sb-p', 'Dùng chung cho mọi công trình. Đổi tên / xoá ở nút ⚙️ cạnh hàng bộ phận.'));
      i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); b.parentNode.querySelector('.sb-dlgf .sb-btn:not(.ghost)').click(); } });
    }, b => {
      const n = String(b.querySelector('input').value || '').trim(); if (!n) { toast('Nhập tên bộ phận'); return false; }
      const ex = catArr().find(c => c.name.toLowerCase() === n.toLowerCase()); if (ex) { done && done(ex.id); return; }
      if (!Array.isArray(data.cats) || !data.cats.length) data.cats = CATS0.map(c => ({ ...c }));
      const id = 'c' + uid(); data.cats.push({ id, name: n, c: CAT_PAL[(data.cats.length - CATS0.length + CAT_PAL.length * 9) % CAT_PAL.length] });
      save(); toast('＋ Đã thêm bộ phận ' + n); done && done(id); render(true);
    }, 'Thêm');
  }
  function catDlg() {   // ⚙️ sửa danh sách bộ phận
    if (!Array.isArray(data.cats) || !data.cats.length) data.cats = CATS0.map(c => ({ ...c }));
    dialog('⚙️ Bộ phận / hạng mục giao việc', b => {
      const draw = () => {
        b.replaceChildren($('p', 'sb-p', 'Đổi tên, đổi màu hoặc xoá. Xoá bộ phận thì các việc của nó chuyển về "' + catName(catDef()) + '".'));
        const box = $('div', 'sb-catedit');
        data.cats.forEach(c => {
          const r = $('div', 'sb-catrow'), col = $('input'); col.type = 'color'; col.value = c.c || '#6B7280'; col.setAttribute('aria-label', 'Màu ' + c.name);
          col.addEventListener('input', () => { c.c = col.value; saveSoon(); });
          const nm = field(c, { k: 'name', lb: 'Tên bộ phận', t: 'text', rr: false });
          const n = S0().reduce((a, S) => a + S.tasks.filter(t => catOf(t) === c.id).length, 0);
          r.append(col, nm, $('small', '', n + ' việc'));
          if (data.cats.length > 1) r.append(delBtn(() => { const keep = data.cats.filter(x => x !== c); data.cats = keep; const def = catDef(); S0().forEach(S => S.tasks.forEach(t => { if (t.cat === c.id) t.cat = def; })); save(); draw(); }));
          box.append(r);
        });
        const add = $('button', 'sb-add', '＋ Thêm bộ phận'); add.type = 'button'; add.addEventListener('click', () => addCat(() => catDlg()));
        b.append(box, add);
      };
      draw();
    }, () => { save(); render(true); }, 'Xong');
  }
  const S0 = () => data.sites;
  const TST = [['todo', 'Chưa làm'], ['doing', 'Đang làm'], ['wait', 'Chờ'], ['done', 'Xong']];
  const MST = [['de', 'Đề xuất'], ['duyet', 'Đã duyệt'], ['dat', 'Đã đặt'], ['ve', 'Đã về']];
  const SDST = [['ve', 'Đang vẽ'], ['tr', 'Đã trình'], ['ok', 'Duyệt'], ['yk', 'Duyệt có ý kiến'], ['tl', 'Trả lại sửa']];   // V1.6.4: Shopdrawing
  const QTYPE = [['ntcv', 'Nghiệm thu công việc'], ['ntgd', 'Nghiệm thu giai đoạn'], ['vl', 'Trình duyệt vật liệu'], ['tn', 'CO/CQ – thí nghiệm'], ['ncr', 'NCR']];   // V1.6.4: QA/QC
  const QRES = [['cho', 'Chờ'], ['dat', 'Đạt'], ['ko', 'Không đạt'], ['kp', 'Đã khắc phục']];
  // 📋 V1.6.7: DANH MỤC HỒ SƠ TRÌNH DUYỆT theo mẫu anh Nhật (file TLC_THL_HTL_TRINH_DUYET_HO_SO.xlsx) – nhóm, mã số kiểm soát, Rev, tình trạng A/B/C, bản cứng, deadline, lịch sử trình lại
  const SGRP = [['MTS', 'Biện pháp thi công', 'TRÌNH DUYỆT BIỆN PHÁP THI CÔNG / METHOD STATEMENT SUBMISSION'], ['SCH', 'Tiến độ', 'TRÌNH DUYỆT KẾ HOẠCH THI CÔNG / MASTER CONSTRUCTION SCHEDULE SUBMISSION'],
    ['MAA', 'Vật liệu', 'TRÌNH DUYỆT VẬT LIỆU / MATERIAL SUBMISSION'], ['OTS', 'Hồ sơ pháp lý / khác', 'TRÌNH DUYỆT HỒ SƠ / OTHER DOCUMENTS SUBMISSION'], ['HSE', 'An toàn – HSE', 'TRÌNH DUYỆT HỒ SƠ HSE / HSE DOCUMENTS SUBMISSION'],
    ['RFA', 'Yêu cầu phê duyệt', 'YÊU CẦU PHÊ DUYỆT / REQUEST FOR APPROVAL'], ['RFI', 'Yêu cầu cung cấp thông tin', 'YÊU CẦU CUNG CẤP THÔNG TIN / REQUEST FOR INFORMATION']];
  const SHDG = ['SHD', 'Bản vẽ thi công – Shopdrawing', 'TRÌNH DUYỆT BẢN VẼ THI CÔNG / SHOP DRAWING SUBMISSION'];
  const SST = [['tk', 'Đang triển khai'], ['tr', 'Đã trình'], ['A', 'A – Chấp thuận'], ['B', 'B – Chấp thuận có ý kiến'], ['BC', 'B/C – Thi công được, trình lại'], ['C', 'C – Không chấp thuận, đệ trình lại'], ['huy', 'Hủy']];
  const SHC = [['', '—'], ['gui', 'Đã gửi bản cứng'], ['nhan', 'Đã nhận lại bản cứng'], ['scan', 'Đã scan']];
  const subPre = S => String(S.subPre || '').trim() || String(S.code || 'DA').toUpperCase().replace(/[^A-Z0-9]+/g, '_');
  const rv = x => 'R' + String(+x.rev || 0).padStart(2, '0');
  const subCode = (S, x) => x.mcode ? String(x.mcode).replace(/_R\d{2}$/i, '') : subAuto(S, x);   // V1.6.9: mã sửa tay (mcode) – để trống thì tự tạo
  const subAuto = (S, x) => [x.d ? x.d.slice(2, 4) + x.d.slice(5, 7) + x.d.slice(8, 10) : '', subPre(S), x.grp, String(x.no || '').padStart(3, '0')].filter(Boolean).join('_');   // V1.9.5: mã không kèm R – phiên bản ở cột R riêng
  const subLate = x => !['A', 'B', 'huy'].includes(x.st) && x.dl && x.dl < today();
  const subBad = x => x.st === 'C' || subLate(x);
  const subManNo = v => { const m = String(v || '').trim().replace(/_R\d{2}$/i, '').match(/(?:^|[_\-.\s])(\d{1,4})$/); return m ? parseInt(m[1], 10) : 0; };   // V2.0.4: số cuối của mã sửa tay (…_OTS_002 → 2)
  const subNext = (S, g) => String(Math.max(0, ...S.subs.filter(x => x.grp === g).map(x => Math.max(parseInt(x.no, 10) || 0, subManNo(x.mcode)))) + 1).padStart(3, '0');   // V2.0.4: tính cả mã sửa tay → dòng mới nối tiếp số
  const subHist = x => (x.hist || []).map(h => 'R' + String(h.r).padStart(2, '0') + ': trình ' + (fdFull(h.d) || '–') + (h.p ? ' · phản hồi ' + fdFull(h.p) : '')).join('\n');
  function subMig(s) {   // V1.6.7: bảng Shopdrawing cũ (V1.6.4) → danh mục trình duyệt nhóm SHD
    if (s.subMig || !Array.isArray(s.shops)) return; s.subMig = 1;
    const M = { ve: 'tk', tr: 'tr', ok: 'A', yk: 'B', tl: 'C' };
    s.shops.forEach((x, i) => { const r = parseInt(String(x.rev || '').replace(/\D/g, ''), 10) || 0;
      s.subs.push({ id: x.id || uid(), grp: 'SHD', no: String(i + 1).padStart(3, '0'), rev: r, t: x.t || '', d: x.d || '', st: M[x.st] || 'tk', hc: '', who: x.who || '', dl: x.due || '', note: [x.code, x.note].filter(Boolean).join(' · '), dir: x.dir || '', hist: [{ r, d: x.d || '' }] }); });
    s.shops = [];
  }
  const ITYPE = [['ht', 'Hiện trường'], ['kt', 'Kỹ thuật'], ['td', 'Tiến độ'], ['cp', 'Chi phí'], ['pd', 'Xin phê duyệt']];
  const IST = [['mo', 'Mới'], ['xl', 'Đang xử lý'], ['cd', 'Chờ duyệt'], ['dong', 'Đã xong']];
  const WX = ['☀️ Nắng', '⛅ Mây', '🌦 Mưa nhỏ', '🌧 Mưa to', '⛔ Nghỉ'];
  const lbl = (L, v) => (L.find(x => x[0] === v) || ['', ''])[1];
  const PHASES0 = ['Chuẩn bị', 'Móng', 'Phần thân', 'Mái', 'Hoàn thiện', 'Nghiệm thu – Bàn giao'];
  const TABS = [['dash', '📊 Tổng quan'], ['plan', '📅 Tiến độ'], ['task', '✅ Công việc'], ['kh', '🗓️ Kế hoạch'], ['crew', '👷 Nhân lực'],
    ['mat', '🧱 Vật tư'], ['cost', '💰 Chi phí'], ['rep', '📑 Báo cáo'], ['qa', '✅ QA/QC Shop'], ['info', 'ℹ️ Thông tin'], ['cp', '💼 Quản lý chi phí'], ['mb', '🏗️ Bàn giao MB']];   // V1.8.0: Quản lý chi phí (KHTC)   // V1.6.8: Shopdrawing gộp vào QA/QC (nhóm SHD)

  function newSite(name, code) {
    const s0 = today();
    return { id: uid(), code: code || ('DA' + String(data.sites.length + 1).padStart(3, '0')), name: name || 'Công trình mới', owner: '', phone: '', addr: '',
      start: s0, end: addD(s0, 180), value: 0, phase: 'Chuẩn bị', note: '', dir: '', drive: '',
      plan: PHASES0.map((g, i) => ({ id: uid(), g, t: g, s: addD(s0, i * 30), e: addD(s0, i * 30 + 29), pct: 0, mile: i === 1 || i === 5 })),
      tasks: [], logs: [], teams: [], mats: [], stock: [], budget: [], costs: [], incomes: [], issues: [], docs: [] };
  }
  const fix = s => { ['plan', 'tasks', 'logs', 'teams', 'staff', 'mats', 'stock', 'budget', 'costs', 'incomes', 'issues', 'docs', 'shops', 'qas', 'subs', 'dmvt', 'mbs', 'vtt', 'vtton', 'vtsub', 'vtrem', 'vtq'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; }); subMig(s); hdDef(s); return s; };
  // V1.9.3: công trình Polaris – địa chỉ + chủ đầu tư mặc định theo HĐ 0711/2026/HĐXD/TTĐN-ACON (ô đang trống thì tự điền, anh sửa ở ✏️)
  const HD_POL = { addr: 'Thửa đất số 14, tờ bản đồ số 56, lô B3 thuộc khu phức hợp đô thị thương mại dịch vụ Royal Era 1, Phường Ngũ Hành Sơn, Thành phố Đà Nẵng', owner: 'Công ty TNHH Tân Thủy Đà Nẵng' };
  function hdDef(s) { if (!/polaris/i.test((s.code || '') + ' ' + (s.name || ''))) return; let ch = 0; if (!s.addr) { s.addr = HD_POL.addr; ch = 1; } if (!s.owner) { s.owner = HD_POL.owner; ch = 1; } if (ch && !RO) setTimeout(() => saveSoon(), 0); }

  // ---------- tính toán ----------
  const plab = p => p.g && p.t ? p.g + ' – ' + p.t : (p.t || p.g || '');
  const dur = p => p.s && p.e ? Math.max(1, days(p.s, p.e) + 1) : 1;
  const planPct = (p, d) => !p.s || !p.e ? 0 : d < p.s ? 0 : d >= p.e ? 100 : Math.round((days(p.s, d) + 1) / dur(p) * 100);
  function progress(S, d = today()) {
    const P = S.plan.filter(p => p.s && p.e); const W = P.reduce((a, p) => a + dur(p), 0);
    if (!W) return { kh: 0, tt: 0 };
    return { kh: Math.round(P.reduce((a, p) => a + planPct(p, d) * dur(p), 0) / W), tt: Math.round(P.reduce((a, p) => a + Math.min(100, num(p.pct)) * dur(p), 0) / W) };
  }
  // V2.1.1: thực tế ≥ 90% = ổn, không tính chậm (phần còn lại thường là defect)
  // V1.3.2: chậm tính theo NGÀY = số ngày đã trôi qua − số ngày làm được (theo % thực tế). ≥3 ngày → đỏ, 1–2 ngày → cam.
  const lagDays = (p, d = today()) => { if (!p.s || !p.e || num(p.pct) >= 90 || d <= p.e) return 0; return days(p.e, d); };   // V2.1.2: chỉ chậm khi QUA ngày kết thúc mà chưa xong (đang trong thời gian làm thì không chậm)
  const NOBG = '⚠ Chưa bàn giao mặt bằng';
  const nbFloors = S => { const out = []; (S.plan || []).forEach(p => { if (p.nobg && num(p.pct) < 100 && p.g && !out.includes(p.g)) out.push(p.g); }); return out; };   // V2.2.63: các tầng chưa bàn giao MB (theo thứ tự tiến độ)
  const pState = p => { const d = today(), tt = num(p.pct), lg = lagDays(p, d);
    if (tt >= 100) return ['ok', 'Xong'];
    if (p.nobg) return ['late', '⚠ Chưa bàn giao MB'];   // V2.2.59: mốc chưa bàn giao mặt bằng → cảnh báo đỏ (thay cho Chậm X ngày)
    if (tt >= 90) return ['ok', 'Đạt ' + tt + '%'];   // V2.1.1: ≥90% coi như ổn (còn ít defect) – không cảnh báo chậm / quá hạn
    if (lg) return ['late', 'Chậm ' + lg + ' ngày'];   // V2.1.2: qua ngày kết thúc mà chưa xong
    if (p.s && d < p.s) return ['', 'Chưa tới'];
    if (!tt) return ['warn', d === p.s ? 'Bắt đầu hôm nay' : 'Tới ngày làm']; return ['run', 'Đang làm']; };   // V2.1.2: tới ngày bắt đầu mà chưa có % → nhắc (cam), không gọi là chậm
  const slowItems = S => S.plan.filter(p => ['late', 'warn'].includes(pState(p)[0])).sort((a, b) => lagDays(b) - lagDays(a));
  function alertBox(W, S, where) {   // 🚨 thanh cảnh báo đỏ: hạng mục chậm + việc quá hạn
    const sl = slowItems(S).filter(p => pState(p)[0] === 'late'), od = S.tasks.filter(taskLate), oi = [], ml = mbLate(S), vo = vtOver(S);
    if (!sl.length && !od.length && !oi.length && !ml.length && !vo.length) return;
    const b = $('div', 'sb-alert'); b.setAttribute('role', 'alert');
    const t = $('div', 'sb-alertt'); t.append($('b', '', '🚨 Cảnh báo'), $('span', '', [sl.length ? sl.length + ' hạng mục chậm tiến độ' : '', od.length ? od.length + ' việc quá hạn' : '', oi.length ? oi.length + ' vấn đề quá hạn' : '', ml.length ? ml.length + ' mốc bàn giao MB trễ' : '', vo.length ? vo.length + ' vật tư vượt dự trù' : ''].filter(Boolean).join(' · ')));
    b.append(t);
    const u = $('ul', 'sb-alertl');
    sl.slice(0, 4).forEach(p => { const li = $('li'); li.append($('span', '', '📅 ' + plab(p)), $('b', '', pState(p)[1] + ' · ' + num(p.pct) + '% / KH ' + planPct(p, today()) + '%')); u.append(li); });
    od.slice(0, 5).forEach(x => { const li = $('li'); li.append(catTag(x.cat), $('span', '', (x.pri === 'cao' ? '🔴 ' : '') + x.t + (x.who ? ' – ' + x.who : '')), $('b', '', 'trễ ' + days(x.due, today()) + ' ngày')); u.append(li); });
    oi.slice(0, 3).forEach(x => { const li = $('li'); li.append($('span', '', '⚠️ ' + (x.t || '').split('\n')[0] + ' – ' + (x.who || 'chưa giao')), $('b', '', 'trễ ' + days(x.due, today()) + ' ngày')); u.append(li); });
    vo.slice(0, 3).forEach(x => { const li = $('li'); li.append($('span', '', '🧱 ' + x.m.name + ' – dùng vượt dự trù đến nay'), $('b', '', '+' + x.p + '%')); u.append(li); });   // V2.2.43
    ml.slice(0, 3).forEach(x => { const li = $('li'); li.append($('span', '', '🏗️ ' + x.f + ' – ' + x.lb.slice(2)), $('b', '', 'trễ ' + x.n + ' ngày')); u.append(li); });   // V2.2.38
    b.append(u);
    if (where === 'dash') { const r = $('div', 'sb-row'); [['plan', '📅 Xem tiến độ'], ['task', '✅ Xem việc quá hạn'], ...(ml.length ? [['mb', '🏗️ Xem bàn giao MB']] : [])].forEach(([k, l]) => { const x = $('button', 'sb-btn sm', l); x.type = 'button'; x.addEventListener('click', () => { tab = k; if (k === 'task') flt.task = 'late'; render(true); window.scrollTo(0, 0); }); r.append(x); }); b.append(r); }
    W.append(b);
  }
  const taskLate = t => t.st !== 'done' && t.due && t.due < today();
  const crewOf = L => Object.values(L.crew || {}).reduce((a, n) => a + num(n), 0) + num(L.other);
  const bchOf = L => L && L.bchT != null ? num(L.bchT) : L && L.bch ? Object.values(L.bch).reduce((a, n) => a + num(n), 0) : Object.values((L && L.staff) || {}).filter(Boolean).length;   // V1.5.6: Ban chỉ huy theo chức vụ
  const qsTxt = L => { const b = bchOf(L), c = crewOf(L); return (b ? 'BCH ' + b + ' · CN ' + c + ' · ' : '') + 'Tổng ' + (b + c) + ' người'; };
  // V1.5.5: danh sách tên người (phụ trách / chịu TN) tự lưu, dùng chung mọi công trình; tên dùng nhiều xếp đầu
  const rememberWho = v => { v = String(v || '').trim(); if (!v || RO) return; data.people = data.people && typeof data.people === 'object' ? data.people : {}; data.people[v] = (data.people[v] || 0) + 1; data.lastWho = v; if (data.peopleOff) data.peopleOff = data.peopleOff.filter(x => x !== v); };
  const bchNames = S => S && Array.isArray(S.roles) ? [...new Set(S.roles.map(r => String(r.who || '').trim()).filter(Boolean))] : [];   // V2.0.5: tên trong Ban chỉ huy (tab Nhân lực)
  const peopleList = S => { const B = bchNames(S); if (B.length) return B;   // V2.0.5: danh sách Người thực hiện = Ban chỉ huy; tên khác vẫn gõ tay được
    const c = { ...(data.people || {}) }, off = new Set(data.peopleOff || []);
    if (S) [...S.tasks.map(t => t.who), ...S.issues.map(x => x.who), ...S.teams.map(t => t.name), ...(S.roles || []).map(x => x.who), ...S.mats.map(m => m.by)].forEach(v => { v = String(v || '').trim(); if (v && !(v in c)) c[v] = 0; });
    return Object.keys(c).filter(v => !off.has(v)).sort((a, b) => c[b] - c[a] || a.localeCompare(b, 'vi')); };
  const whoAll = el => { let old = null, ph0 = '';   // V2.2.2: bấm vào ô tên người → hiện ĐỦ danh sách Ban chỉ huy (tạm xoá chữ để danh sách không lọc), bỏ ra không chọn thì trả lại tên cũ
    el.addEventListener('focus', () => { if (el.readOnly || !el.value) return; old = el.value; ph0 = el.placeholder; el.placeholder = old; el.value = ''; });
    el.addEventListener('input', () => { old = null; });
    el.addEventListener('blur', () => { if (old != null) { if (!el.value) el.value = old; el.placeholder = ph0; } old = null; }); };
  const peopleDl = S => { const dl = $('datalist'); dl.id = 'sb-people'; peopleList(S).forEach(v => { const o = $('option'); o.value = v; dl.append(o); }); return dl; };
  function peopleDlg(S) {
    dialog('👤 Danh sách tên người', b => {
      if (bchNames(S).length) { b.append($('p', 'sb-p', 'Danh sách chọn = họ tên trong BAN CHỈ HUY (tab 👷 Nhân lực). Muốn thêm / bớt người thì sửa ở đó. Tên khác vẫn gõ tay vào ô được.')); const u = $('ul', 'sb-list'); bchNames(S).forEach(v => u.append($('li', '', v))); b.append(u); return; }   // V2.0.5
      b.append($('p', 'sb-p', 'Tên gõ vào ô Người phụ trách / Người chịu TN tự lưu ở đây để chọn lại. Bấm ✕ để bỏ tên gõ nhầm.'));
      const u = $('ul', 'sb-list'); const L = peopleList(S);
      if (!L.length) u.append($('li', 'sb-none', 'Chưa có tên nào'));
      L.forEach(v => { const li = $('li'); const x = $('button', 'sb-rpx', '✕'); x.type = 'button'; x.title = 'Bỏ khỏi danh sách'; x.setAttribute('aria-label', 'Bỏ ' + v);
        x.addEventListener('click', () => { data.peopleOff = [...new Set([...(data.peopleOff || []), v])]; if (data.people) delete data.people[v]; if (data.lastWho === v) data.lastWho = ''; li.remove(); save(); });
        li.append($('span', '', v), $('small', '', (data.people || {})[v] ? (data.people[v] + ' lần') : ''), x); u.append(li); });
      b.append(u);
    }, () => { render(true); }, 'Xong');
  }
  const spent = (S, b) => S.costs.filter(c => !b || c.cat === b).reduce((a, c) => a + num(c.amt), 0);
  const stockOf = S => { const m = new Map(); for (const x of S.stock) { const k = (x.name || '').trim().toLowerCase() + '|' + (x.unit || '').trim(); if (!x.name) continue;
    const o = m.get(k) || { name: x.name.trim(), unit: x.unit || '', in: 0, out: 0 }; o[x.io === 'out' ? 'out' : 'in'] += num(x.qty); m.set(k, o); } return [...m.values()]; };

  // ---------- 🔔 Todo HaoHao ----------
  const todoOf = r => r && r.todoId ? todos.find(t => t.id === r.todoId) : null;
  function remind(r, text, S) {
    const old = todoOf(r);
    if (old) { todos = todos.filter(t => t !== old); delete r.todoId; saveTodos(); save(); render(true); toast('Đã bỏ nhắc trong Todo HaoHao'); return; }
    if (!(text || '').trim()) return toast('Gõ nội dung trước rồi bấm 🔔');
    const id = 't' + Date.now().toString(36) + uid().slice(0, 3);
    todos.push({ id, text: text.trim() + ' · ' + (S.code ? S.code + ' ' : '') + S.name, done: r.st === 'done' || r.st === 'dong', due: r.due ? r.due + 'T07:30' : '', notified: false, sb: S.id });
    r.todoId = id; saveTodos(); save(); render(true);
    toast(r.due ? '🔔 HaoHao sẽ nhắc lúc 7:30 ngày ' + fdFull(r.due) : '🔔 Đã đưa sang Todo HaoHao (chưa có hạn – thêm Hạn để được nhắc giờ)');
  }
  function todoSync() {
    let ch = false;
    for (const S of data.sites) for (const L of [S.tasks, S.issues]) for (const r of L) {
      if (!r.todoId) continue; const t = todos.find(x => x.id === r.todoId);
      if (!t) { delete r.todoId; ch = true; continue; }
      const isTask = L === S.tasks, dn = isTask ? r.st === 'done' : r.st === 'dong';
      if (!!t.done !== dn) { r.st = t.done ? (isTask ? 'done' : 'dong') : (isTask ? 'todo' : 'xl'); ch = true; }
    }
    return ch;
  }
  function todoPush(r, isTask) {   // sửa việc bên này → cập nhật việc bên Todo
    const t = todoOf(r); if (!t) return;
    t.done = isTask ? r.st === 'done' : r.st === 'dong';
    if (r.due && (!t.due || t.due.slice(0, 10) !== r.due)) { t.due = r.due + 'T07:30'; t.notified = false; }
    saveTodos();
  }

  // ---------- ô nhập & bảng kiểu Excel ----------
  // cols: { k, lb, t: text|area|date|num|money|sel|chk|calc, o: [[v,lb]], w, ph, f: r => node|string (calc), rr: vẽ lại khi đổi, on: (r) => sau khi đổi }
  const grow = el => { if (!el.isConnected) return; el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; };
  function field(r, c, after) {
    let el;
    if (c.t === 'sel') { el = $('select', 'sb-in'); (typeof c.o === 'function' ? c.o() : c.o).forEach(([v, l]) => { const o = $('option', '', l); o.value = v; el.append(o); }); el.value = r[c.k] == null ? '' : r[c.k]; }
    else if (c.t === 'chk') { el = $('input', 'sb-chk'); el.type = 'checkbox'; el.checked = !!r[c.k]; }
    else if (c.t === 'area') { el = $('textarea', 'sb-in sb-ta'); el.rows = c.rows || 2; el.value = esc(r[c.k]); }
    else { el = $('input', 'sb-in'); el.type = c.t === 'date' ? 'date' : 'text';
      if (c.t === 'money' || c.t === 'num') { el.inputMode = 'decimal'; el.classList.add('r'); el.value = r[c.k] ? (c.t === 'money' ? money(r[c.k]) : String(r[c.k])) : ''; }
      else el.value = esc(r[c.k]); }
    if (c.ph && !RO) el.placeholder = c.ph; el.setAttribute('aria-label', c.lb || c.k);
    if (c.dl && !RO) { el.setAttribute('list', c.dl); el.autocomplete = 'off'; }   // V2.2.43: gợi ý tên (vd vật tư theo dự trù)
    if (c.who && !RO) { el.setAttribute('list', 'sb-people'); el.autocomplete = 'off'; el.addEventListener('change', () => rememberWho(el.value)); whoAll(el); }   // V1.5.5
    if (c.t === 'area') { el.classList.add('sb-grow'); el.addEventListener('input', () => grow(el)); }   // V1.5.5: tự xuống dòng, ô tự cao theo chữ
    if (RO) { if (el.tagName === 'SELECT' || c.t === 'chk') el.disabled = true; else el.readOnly = true; }
    const get = () => c.t === 'chk' ? el.checked : (c.t === 'money' || c.t === 'num') ? num(el.value) : el.value;
    el.addEventListener('input', () => { if (c.t !== 'money') { r[c.k] = get(); if (!c.ns) saveSoon(); } });
    el.addEventListener('change', () => {
      r[c.k] = get(); if (c.t === 'money') el.value = r[c.k] ? money(r[c.k]) : '';
      if (c.on) c.on(r); if (!c.ns) save(); if (after) after();
      if (c.rr !== false) { if (c.t === 'sel' || c.t === 'chk') setTimeout(() => render(true), 0); else { dirty = true; setTimeout(() => render(), 0); } }   // ô chữ / ngày: vẽ lại khi rời bảng (không cướp con trỏ)
    });
    if (c.t === 'money') el.addEventListener('focus', () => { el.value = r[c.k] ? String(r[c.k]) : ''; });
    return el;
  }
  function table(rows, cols, o = {}) {
    const box = $('div', 'sb-tw'), t = $('table', 'sb-t'), th = $('thead'), hr = $('tr');
    if (o.num !== false) hr.append($('th', 'n', '#'));
    cols.forEach(c => { const h = $('th', c.t === 'money' || c.t === 'num' ? 'r' : '', c.lb); if (c.w) h.style.width = c.w; hr.append(h); });
    hr.append($('th', 'x')); th.append(hr); t.append(th);
    const tb = $('tbody');
    rows.forEach((r, i) => {
      const tr = $('tr', o.cls ? o.cls(r) : ''); if (r.id) tr.dataset.id = r.id;
      if (o.num !== false) tr.append($('td', 'n', String(i + 1)));
      cols.forEach(c => { const td = $('td', c.t === 'calc' ? 'calc' : ''); if (c.t === 'calc') { const v = c.f(r); td.append(v instanceof Node ? v : $('span', '', v)); } else td.append(field(r, c)); tr.append(td); });
      const x = $('td', 'x'); if (r.gx) { tr.title = 'Người được chia sẻ nhập: ' + r.gx; x.append($('small', 'sb-gx', '✍ ' + String(r.gx).split('@')[0])); } if (RO) { tr.append(x); tb.append(tr); return; } if (o.extra) o.extra(r, x); x.append(delBtn(() => { o.list.splice(o.list.indexOf(r), 1); if (r.todoId) { todos = todos.filter(z => z.id !== r.todoId); saveTodos(); } save(); render(true); }));
      tr.append(x); tb.append(tr);
    });
    t.append(tb);
    if (!rows.length) { const tr = $('tr'), td = $('td', 'sb-none', o.empty || 'Chưa có dòng nào'); td.colSpan = cols.length + (o.num !== false ? 2 : 1); tr.append(td); tb.append(tr); }
    box.append(t);
    if (o.add && !RO) { const a = $('button', 'sb-add', o.addLb || '＋ Thêm dòng'); a.type = 'button'; a.addEventListener('click', () => { const r = o.add(); o.list.push(r); save(); render(true); setTimeout(() => { const tr = root.querySelector('tr[data-id="' + r.id + '"]'); const inp = tr && tr.querySelector('input[type=text],textarea'); if (inp) { inp.focus(); tr.scrollIntoView({ block: 'nearest' }); } }, 0); }); box.append(a); }
    return box;
  }
  function delBtnTxt(txt, ask, fn) {
    const b = $('button', 'sb-btn ghost sm', txt); b.type = 'button';
    b.addEventListener('click', () => { if (b.classList.contains('arm')) return fn(); b.classList.add('arm'); b.textContent = ask + ' Bấm lần nữa'; setTimeout(() => { b.classList.remove('arm'); b.textContent = txt; }, 3000); });
    return b;
  }
  function delBtn(fn) {
    const b = $('button', 'sb-del', '🗑'); b.type = 'button'; b.title = 'Xoá (bấm 2 lần)'; b.setAttribute('aria-label', 'Xoá');
    b.addEventListener('click', () => { if (b.classList.contains('arm')) return fn(); b.classList.add('arm'); b.textContent = 'Xoá?'; setTimeout(() => { b.classList.remove('arm'); b.textContent = '🗑'; }, 2500); });
    return b;
  }
  const bellBtn = (r, text, S) => { const on = !!todoOf(r), b = $('button', 'sb-bell' + (on ? ' on' : ''), on ? '🔔' : '🔕'); b.type = 'button';
    b.title = on ? 'Đang nhắc trong Todo HaoHao – bấm để bỏ' : 'Đưa sang Todo HaoHao để nhắc (7:30 ngày đến hạn)'; b.addEventListener('click', () => remind(r, text(), S)); return b; };
  const chips = (L, cur, fn) => { const w = $('div', 'sb-chips'); L.forEach(([v, l, n]) => { const b = $('button', 'sb-chip' + (v === cur ? ' on' : ''), l + (n != null ? ' · ' + n : '')); b.type = 'button'; b.addEventListener('click', () => fn(v)); w.append(b); }); return w; };
  const card = (title, cls) => { const c = $('section', 'sb-card ' + (cls || '')); if (title) c.append($('h3', '', title)); return c; };
  const kpi = (lb, v, sub, tone) => { const k = $('div', 'sb-kpi ' + (tone || '')); k.append($('span', '', lb), $('b', '', v)); if (sub) k.append($('small', '', sub)); return k; };
  const bar = (pc, tone) => { const b = $('div', 'sb-bar ' + (tone || '')), i = $('i'); i.style.width = Math.max(0, Math.min(100, pc)) + '%'; b.append(i); return b; };
  const sec = (W, t, sub) => { const h = $('div', 'sb-sech'); h.append($('h2', '', t)); if (sub) h.append($('span', '', sub)); W.append(h); return h; };

  // ---------- hộp thoại ----------
  function dialog(title, build, onOk, okLb = 'Lưu') {
    root.querySelectorAll('.sb-dlg').forEach(x => x.remove());
    const bg = $('div', 'sb-dlg'), cd = $('div', 'sb-dlgc'); cd.setAttribute('role', 'dialog'); cd.setAttribute('aria-label', title);
    const body = $('div', 'sb-dlgb'); build(body);
    const ok = $('button', 'sb-btn', okLb), no = $('button', 'sb-btn ghost', 'Huỷ'), row = $('div', 'sb-dlgf'); row.append(no, ok);
    const close = () => bg.remove();
    ok.addEventListener('click', () => { if (onOk(body) !== false) close(); }); no.addEventListener('click', close);
    bg.addEventListener('click', e => { if (e.target === bg) close(); }); cd.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    cd.append($('div', 'sb-dlgt', title), body, row); bg.append(cd); root.append(bg);
    const f = body.querySelector('input,select,textarea'); if (f) f.focus();
    return { close, body, row };
  }
  const lab = (lb, el, full) => { const l = $('label', 'sb-f' + (full ? ' full' : '')); l.append($('span', '', lb), el); return l; };
  function infoDlg(S, isNew) {
    const tmp = { ...S };
    const F = [['code', 'Mã công trình', 'text', 'DA001'], ['name', 'Tên công trình', 'text', 'Nhà phố anh A – Hoà Xuân'], ['owner', 'Chủ đầu tư', 'text'], ['phone', 'SĐT chủ đầu tư', 'text'],
      ['addr', 'Địa chỉ', 'text'], ['start', 'Khởi công', 'date'], ['end', 'Hoàn thành (kế hoạch)', 'date'], ['value', 'Giá trị hợp đồng (₫)', 'money'], ['phase', 'Giai đoạn hiện tại', 'text', 'Móng / Phần thân…'], ['note', 'Ghi chú', 'area']];
    dialog(isNew ? '🏗️ Tạo công trình mới' : '✏️ Thông tin công trình', b => {
      const g = $('div', 'sb-fg'); F.forEach(([k, lb, t, ph]) => { const el = field(tmp, { k, lb, t, ph, rr: false, ns: true }); if (k === 'phase') { el.setAttribute('list', 'sb-phl'); const dl = $('datalist'); dl.id = 'sb-phl'; [...new Set([...S.plan.map(p => p.g), ...PHASES0])].filter(Boolean).forEach(v => { const o = $('option'); o.value = v; dl.append(o); }); g.append(dl); } g.append(lab(lb, el, t === 'area' || k === 'name' || k === 'addr')); });
      b.append(g);
      if (!isNew) { const d = $('div', 'sb-danger'); d.append($('span', '', 'Xoá hẳn công trình này và toàn bộ dữ liệu của nó'), delBtn(() => { data.sites = data.sites.filter(x => x !== S); data.cur = data.sites[0] ? data.sites[0].id : null; save(); root.querySelectorAll('.sb-dlg').forEach(x => x.remove()); render(true); toast('Đã xoá công trình'); })); b.append(d); }
    }, b => {
      b.querySelectorAll('input,textarea').forEach(i => i.dispatchEvent(new Event('change')));
      if (!String(tmp.name || '').trim()) { toast('Cần nhập tên công trình'); return false; }
      Object.assign(S, tmp); if (isNew) { data.sites.push(S); data.cur = S.id; tab = 'dash'; }
      save(); render(true); toast(isNew ? '✅ Đã tạo ' + S.name : '✅ Đã lưu thông tin');
    }, isNew ? 'Tạo công trình' : 'Lưu');
  }

  // ---------- khung trang ----------
  // 📄 V1.7.8: xuất PDF tab đang mở – hộp in của Chrome (chọn "Lưu dưới dạng PDF"), A4 ngang, đầu trang tên công trình + tab + ngày
  function pdfBtn(S) {
    const w = $('span', 'sb-pdfw'), b = $('button', 'sb-btn ghost sm', '📄 Xuất PDF'), o = $('button', 'sb-btn ghost sm sb-pdfo'); b.type = o.type = 'button';   // V2.2.26: chọn khổ A4 đứng / ngang theo từng tab
    const lb = () => { const L = pdfOri(); o.textContent = L ? '↔ A4 ngang' : '↕ A4 đứng'; o.title = 'Khổ giấy khi xuất PDF tab này – bấm để đổi ' + (L ? 'sang A4 đứng' : 'sang A4 ngang') + ' (nhớ theo từng tab)'; b.title = 'Xuất tab đang mở ra file PDF (' + (L ? 'A4 ngang' : 'A4 đứng') + ') – trong hộp in chọn "Lưu dưới dạng PDF"'; };
    o.addEventListener('click', () => { data.pdfOri = { ...(data.pdfOri || {}), [tab]: pdfOri() ? 'p' : 'l' }; save(); lb(); });
    b.addEventListener('click', () => pdfTab(S)); lb(); w.append(b, o); return w;
  }
  const pdfOri = () => { const v = (data.pdfOri || {})[tab]; return v ? v === 'l' : !['rep', 'log', 'kh'].includes(tab); };   // true = A4 ngang · mặc định: báo cáo / kế hoạch tuần đứng, các tab bảng (QA/QC, hồ sơ, vật tư…) ngang
  function pdfTab(S) {
    const body = root.querySelector('.sb-body'); if (!body || !S) return;
    if (root.querySelector('article.sb-rp')) {   // V2.2.28: tab có văn bản báo cáo / kế hoạch → in đúng văn bản, không khung đầu trang, không chữ của trình duyệt
      const ps = document.createElement('style'); ps.textContent = '@page { size: A4 ' + (pdfOri() ? 'landscape' : 'portrait') + '; margin: 0; }'; document.head.append(ps);
      const t0 = document.title; document.title = (S.code || 'CONG-TRINH') + ' - ' + ((root.querySelector('article.sb-rp .sb-rpk') || {}).textContent || 'Bao cao').trim();
      document.body.classList.add('sb-printing'); const done = () => { window.removeEventListener('afterprint', done); document.body.classList.remove('sb-printing'); ps.remove(); document.title = t0; };
      window.addEventListener('afterprint', done); setTimeout(() => { window.print(); setTimeout(() => { if (document.body.classList.contains('sb-printing')) done(); }, 1500); }, 50); return; }
    if (tab === 'cp' && cpF && !cpF.hidden) { try { cpF.contentWindow.KHTCPrint((S.code || 'CONG-TRINH') + ' - Quản lý chi phí - ' + today()); } catch {} return; }
    const tl = ((TABS.find(([k]) => k === tab) || [])[1] || '').trim(), now = new Date(), t0 = document.title;
    const h = $('div', 'sb-pdfh'); h.append($('b', '', (S.code ? S.code + ' · ' : '') + (S.name || '')), $('span', '', tl), $('small', '', 'Xuất lúc ' + now.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })));
    body.prepend(h);
    const LS = pdfOri(), PW = LS ? 1030 : 700, zs = [...body.querySelectorAll('.sb-tw, .sb-gwrap')].map(w => { const ow = w.style.width; w.style.width = PW + 'px'; const sw = w.scrollWidth; w.style.width = ow; const z = Math.min(1, PW / Math.max(1, sw)); const o = w.style.zoom; if (z < 1) w.style.zoom = z.toFixed(3); return [w, o]; });   // bảng rộng → thu vừa khổ A4 ngang
    const fn = (S.code || 'CONG-TRINH') + ' - ' + tl.replace(/^\S+\s+/, '') + ' - ' + today();
    const ps = document.createElement('style'); ps.textContent = '@page { size: A4 ' + (LS ? 'landscape' : 'portrait') + '; margin: 10mm 10mm 12mm; @bottom-right { content: "Trang " counter(page) "/" counter(pages); font: 9pt "Segoe UI", sans-serif; color: #6B625B; } @bottom-left { content: "HaoHao · Site Brain"; font: 9pt "Segoe UI", sans-serif; color: #9A918A; } }'; document.head.append(ps);   // chỉ lúc xuất PDF – không đụng khổ in báo cáo ngày
    const ed = [...body.querySelectorAll('input[type=date]')].filter(x => !x.value); ed.forEach(x => x.classList.add('sb-pdfe'));   // ô ngày trống → không in mm/dd/yyyy
    document.title = fn; body.classList.add('sb-pdfz'); document.body.classList.add('sb-pdf');
    const done = () => { window.removeEventListener('afterprint', done); document.body.classList.remove('sb-pdf'); body.classList.remove('sb-pdfz'); h.remove(); ps.remove(); ed.forEach(x => x.classList.remove('sb-pdfe')); zs.forEach(([w, o]) => { w.style.zoom = o; }); document.title = t0; };
    window.addEventListener('afterprint', done);
    setTimeout(() => { window.print(); setTimeout(() => { if (document.body.classList.contains('sb-pdf')) done(); }, 1500); }, 60);
  }
  function head(W, S) {
    const h = $('div', 'sb-head');
    const br = $('div', 'sb-brand'), im = document.createElement('img'); im.src = window.SB_ICON || 'icons/icon48.png'; im.alt = '';
    const tx = $('div'); tx.append($('b', '', 'SITE BRAIN'), $('small', '', 'Điều hành công trình')); br.append(im, tx); h.append(br);
    if (GUEST) {   // 👥 V1.6.0: trang người được chia sẻ – chỉ tên công trình + người chia sẻ
      if (S) h.append($('b', 'sb-gname', (S.code ? S.code + ' · ' : '') + (S.name || '')));
      h.append($('small', 'sb-upd', '👥 Được chia sẻ bởi ' + GUEST.o));
      const sp = $('div'); sp.style.flex = '1'; h.append(sp, pdfBtn(S), acctBtn());
      const hm0 = $('a', 'sb-btn ghost sm', '🏠 Trang của tôi'); hm0.href = '/cong-trinh'; h.append(hm0); W.append(h); return; }
    if (S) {
      const sel = $('select', 'sb-sitesel'); sel.setAttribute('aria-label', 'Chọn công trình');
      data.sites.forEach(x => { const o = $('option', '', (x.code ? x.code + ' · ' : '') + x.name); o.value = x.id; sel.append(o); });
      sel.value = S.id; sel.addEventListener('change', () => { data.cur = sel.value; save(); render(true); }); h.append(sel);
      if (!RO) { const ed = $('button', 'sb-btn ghost sm sb-ico', '✏️'); ed.type = 'button'; ed.title = 'Sửa thông tin công trình'; ed.setAttribute('aria-label', 'Sửa thông tin công trình'); ed.addEventListener('click', () => infoDlg(S)); h.append(ed); }
    }
    if (RO) { const t = new Date(window.SB_RO.at || Date.now()); h.append($('small', 'sb-upd', '🕐 Cập nhật ' + t.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + t.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })));
      const rl = $('button', 'sb-btn ghost sm', '↻'); rl.type = 'button'; rl.title = 'Tải lại'; rl.setAttribute('aria-label', 'Tải lại'); rl.addEventListener('click', () => location.reload()); if (S) h.append(pdfBtn(S)); h.append(rl); W.append(h); return; }
    const sp = $('div'); sp.style.flex = '1'; h.append(sp);
    const add = $('button', 'sb-btn sm', '＋ Công trình'); add.type = 'button'; add.addEventListener('click', () => infoDlg(newSite(''), true));
    // V1.4.7: gộp Sao lưu + Khôi phục vào 1 nút "💾 Dữ liệu ▾" cho đầu trang gọn 1 hàng
    const dw = $('div', 'sb-menuw'), dv = $('button', 'sb-btn ghost sm', '💾 Dữ liệu ▾'); dv.type = 'button'; dv.title = 'Sao lưu / khôi phục dữ liệu'; dv.setAttribute('aria-haspopup', 'true'); dv.setAttribute('aria-expanded', 'false');
    const mn = $('div', 'sb-menu'); mn.hidden = true;
    const mi = (lb, sub, fn) => { const b = $('button', 'sb-mi'); b.type = 'button'; b.append($('b', '', lb), $('small', '', sub)); b.addEventListener('click', () => { close(); fn(); }); mn.append(b); };
    const close = () => { mn.hidden = true; dv.setAttribute('aria-expanded', 'false'); document.removeEventListener('click', out, true); };
    const out = e => { if (!dw.contains(e.target)) close(); };
    dv.addEventListener('click', () => { if (!mn.hidden) return close(); mn.hidden = false; dv.setAttribute('aria-expanded', 'true'); setTimeout(() => document.addEventListener('click', out, true)); });
    dw.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); dv.focus(); } });
    mi('💾 Sao lưu', 'Tải file chụp toàn bộ dữ liệu (.json)', backup); mi('📂 Khôi phục', 'Nạp lại từ file sao lưu', restore);
    dw.append(dv, mn);
    const shb = $('button', 'sb-btn ghost sm', '👥 Chia sẻ'); shb.type = 'button'; shb.title = 'Cho Gmail khác xem và nhập Tiến độ, Nhân lực, Vật tư, Báo cáo, QA/QC, Thông tin công trình này'; shb.addEventListener('click', () => shareDlg(S));
    const bt = $('button', 'sb-btn ghost sm', '🤖 Bot Zalo'); bt.type = 'button'; bt.title = 'Gửi tổng quan vào Zalo mỗi ngày'; bt.addEventListener('click', botDlg);
    if (botCfg.on && botCfg.chatId) bt.append($('i', 'sb-on', '●'));
    if (botCfg.err) { bt.classList.add('err'); bt.title = '⚠ Lần gửi gần nhất lỗi: ' + botCfg.err; }
    const mb = $('button', 'sb-btn ghost sm', '📱 Điện thoại'); mb.type = 'button'; mb.title = 'Xem trang Công trình trên điện thoại'; mb.addEventListener('click', mobileDlg);
    if (mobCfg.on) mb.append($('i', 'sb-on', '●')); if (mobCfg.on && mobCfg.err) { mb.classList.add('err'); mb.title = '⚠ Đồng bộ lỗi: ' + mobCfg.err; }
    h.append(acctBtn()); if (S) h.append(shb); if (!WEB) h.append(mb, bt); h.append(add); if (S) h.append(pdfBtn(S)); h.append(dw); W.append(h);
  }
  // 📱 V1.2.7: xem trên điện thoại – đẩy bản chụp (bỏ ảnh) lên máy chủ HaoHao; điện thoại mở haohao-gia.nhatphan79.workers.dev/cong-trinh#<mã>
  const CT_API = 'https://haohao-gia.nhatphan79.workers.dev/ct', CT_PAGE = 'https://haohao-gia.nhatphan79.workers.dev/cong-trinh#';
  let mobCfg = {}, pushT = 0, lastPush = '';
  const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(x => 'abcdefghijklmnopqrstuvwxyz0123456789'[x % 36]).join(''); };
  if (!RO) chrome.storage.local.get('siteMobile').then(r => { mobCfg = r.siteMobile || {}; if (mobCfg.on) pushSoon(3000); }).catch(() => {});
  const snap = () => ({ cur: data.cur, sites: data.sites.map(S => ({ ...S, dir: '', drive: '', docs: [], logs: (S.logs || []).map(L => { const { photos, ...o } = L; return { ...o, pc: (photos || []).length }; }) })) });
  function pushSoon(ms = 15000) { if (RO || !mobCfg.on) return; clearTimeout(pushT); pushT = setTimeout(pushNow, ms); }
  async function pushNow() {
    if (RO || !mobCfg.on || !mobCfg.id) return;
    const v = snap(), js = JSON.stringify(v); if (js === lastPush) return;
    try {
      const r = await fetch(CT_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: mobCfg.id, w: mobCfg.w, v }) }).then(x => x.json());
      if (!r.ok) throw new Error(r.error || 'lỗi máy chủ');
      lastPush = js; mobCfg.at = Date.now(); mobCfg.err = '';
    } catch (e) { mobCfg.err = String(e.message || e); }
    chrome.storage.local.set({ siteMobile: mobCfg }).catch(() => {});
  }
  const ctDel = c => fetch(CT_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: c.id, w: c.w, del: 1 }) }).catch(() => {});
  function mobileDlg() {
    const D = dialog('📱 Xem trên điện thoại', b => {
      b.append($('p', 'sb-p', 'Bật lên là HaoHao tự gửi bản chụp trang Công trình lên máy chủ HaoHao mỗi khi anh sửa (chậm khoảng 15 giây). Mở link dưới trên điện thoại để xem – chỉ xem, không sửa. Ảnh nhật ký và đường dẫn thư mục trên máy không gửi đi.'));
      const box = $('div', 'sb-mob');
      const draw = () => {
        box.replaceChildren();
        if (!mobCfg.on) { const on = $('button', 'sb-btn', '📱 Bật xem trên điện thoại'); on.type = 'button';
          on.addEventListener('click', async () => { mobCfg = { ...mobCfg, on: true, id: mobCfg.id || rnd(24), w: mobCfg.w || rnd(40) }; await chrome.storage.local.set({ siteMobile: mobCfg }); lastPush = ''; on.disabled = true; on.textContent = '⏳ Đang gửi…'; await pushNow(); draw(); render(true); });
          box.append(on); return; }
        const url = CT_PAGE + mobCfg.id, q = $('div', 'sb-qr');
        try { const qr = qrcode(0, 'M'); qr.addData(url); qr.make(); const im = document.createElement('img'); im.src = qr.createDataURL(5, 2); im.alt = 'Mã QR mở trang Công trình'; q.append(im); } catch {}
        const lk = $('a', 'sb-link', url); lk.href = url; lk.target = '_blank'; lk.rel = 'noopener';
        const st = $('div', 'sb-note' + (mobCfg.err ? ' bad' : ''), mobCfg.err ? '⚠ Gửi lỗi: ' + mobCfg.err : mobCfg.at ? '✅ Đã gửi lúc ' + new Date(mobCfg.at).toLocaleString('vi-VN') : '⏳ Chưa gửi');
        const row = $('div', 'sb-row');
        const cp = $('button', 'sb-btn sm', '📋 Chép link'); cp.type = 'button'; cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(url); toast('📋 Đã chép – gửi sang Zalo điện thoại của anh'); } catch {} });
        const now = $('button', 'sb-btn ghost sm', '⬆ Gửi ngay'); now.type = 'button'; now.addEventListener('click', async () => { lastPush = ''; now.disabled = true; await pushNow(); draw(); });
        const nw = $('button', 'sb-btn ghost sm', '🔄 Đổi link'); nw.type = 'button'; nw.title = 'Link cũ ngừng xem được (khi lỡ gửi nhầm người)';
        nw.addEventListener('click', async () => { ctDel(mobCfg); mobCfg = { on: true, id: rnd(24), w: rnd(40) }; lastPush = ''; await pushNow(); draw(); toast('🔄 Đã đổi link – link cũ không xem được nữa'); });
        const off = $('button', 'sb-x', 'Tắt & xoá trên máy chủ'); off.type = 'button';
        off.addEventListener('click', async () => { ctDel(mobCfg); mobCfg = {}; await chrome.storage.local.set({ siteMobile: mobCfg }); draw(); render(true); toast('Đã tắt – dữ liệu trên máy chủ đã xoá'); });
        row.append(cp, now, nw);
        const tx = $('div', 'sb-mobt'); tx.append($('b', '', 'Quét mã QR bằng Zalo / camera điện thoại'), lk, st, row);
        box.append(q, tx, off, $('div', 'sb-note', '💡 Ai có link này đều xem được – chỉ gửi cho người tin cậy. Trên điện thoại bấm "Thêm vào màn hình chính" để mở như app.'));
      };
      draw(); b.append(box);
    }, () => {}, 'Xong');
    D.row.querySelector('.ghost').style.display = 'none';
  }
  // 🔐 V1.3.0: tài khoản Google – đồng bộ máy tính ⇄ điện thoại
  const LOGIN_URL = SB_API + '/cong-trinh';
  let acct = {};
  if (!WEB && !RO) { chrome.storage.local.get('sbAuth').then(r => { acct = r.sbAuth || {}; if (ready) render(); if (acct.token) syncSoon(); }).catch(() => {});
    chrome.storage.onChanged.addListener((ch, a) => { if (a === 'local' && ch.sbAuth) { acct = ch.sbAuth.newValue || {}; render(); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && acct.token) syncSoon(); }); }
  const A = () => WEB ? (window.SB_AUTH || {}) : acct;
  const hm = t => t ? new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
  // 👥 V1.6.0: CHIA SẺ công trình cho Gmail khác (họ đăng nhập trang điện thoại /cong-trinh, xem + nhập Kế hoạch & Báo cáo)
  function shareDlg(S) {
    const a = A();
    if (!a.token) return dialog('👥 Chia sẻ công trình', b => { b.append($('p', 'sb-p', 'Cần đăng nhập Google trước (nút 🔐 Đăng nhập Google ở đầu trang) – dữ liệu phải lưu trên máy chủ thì người khác mới xem được.')); }, () => {}, 'Đóng');
    const api = (m, body) => fetch(SB_API + '/sb/share' + (m === 'GET' ? '?s=' + encodeURIComponent(S.id) : ''), { method: m, headers: { authorization: 'Bearer ' + a.token, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(r => r.json()).catch(() => ({ ok: false, error: 'mất mạng' }));
    dialog('👥 Chia sẻ: ' + (S.code ? S.code + ' · ' : '') + S.name, b => {
      b.append($('p', 'sb-p', '👷 Thành viên: thấy + nhập Tiến độ, Nhân lực, Vật tư, Báo cáo, QA/QC Shop, Thông tin (danh mục vật tư duyệt) – không thấy tiền. ⭐ Toàn quyền: thấy + nhập TẤT CẢ như anh (cả Chi phí, Quản lý chi phí, Hồ sơ).'));
      const f = $('form', 'sb-row'), em = $('input', 'sb-in'); em.type = 'email'; em.placeholder = 'gmail người cần chia sẻ'; em.setAttribute('aria-label', 'Gmail người được chia sẻ'); em.autocomplete = 'off'; em.style.flex = '1';
      const rs = () => { const x = $('select', 'sb-in sb-role'); [['m', '👷 Thành viên'], ['f', '⭐ Toàn quyền']].forEach(([v, t]) => { const o = $('option', '', t); o.value = v; x.append(o); }); x.setAttribute('aria-label', 'Quyền'); return x; };   // V2.0.2: phân quyền
      const nr = rs(); const ad = $('button', 'sb-btn sm', '＋ Thêm'); f.append(em, nr, ad); b.append(f);
      const ul = $('ul', 'sb-list sb-shl'), st = $('div', 'sb-note'); b.append(ul, st);
      const link = LOGIN_URL + '?g=' + encodeURIComponent(String(a.email || '').toLowerCase()) + '&s=' + encodeURIComponent(S.id);   // V1.6.1: link đi thẳng vào công trình
      const msg = em => '🏗️ ' + S.name + ' – dữ liệu công trình dùng chung:\n' + link + (em ? '\nĐăng nhập bằng Gmail: ' + em : '');
      const copy = async em => { const t = msg(em); try { await navigator.clipboard.writeText(t); toast('📋 Đã chép link – dán vào Zalo'); } catch { st.textContent = t; } };
      const show = r => { ul.replaceChildren(); if (!r.ok) { st.textContent = '⚠ ' + (r.error || 'Lỗi'); return; } st.textContent = r.list.length ? '' : 'Chưa chia sẻ cho ai.';
        r.list.forEach(x => { const li = $('li'); li.append($('span', '', (x.role === 'f' ? '⭐ ' : '👤 ') + x.email)); const rl = rs(); rl.value = x.role === 'f' ? 'f' : 'm'; rl.title = 'Đổi quyền của ' + x.email; rl.addEventListener('change', async () => { rl.disabled = true; const r2 = await api('POST', { s: S.id, email: x.email, role: rl.value }); if (r2.ok) toast((rl.value === 'f' ? '⭐ Toàn quyền: ' : '👷 Thành viên: ') + x.email); show(r2); }); const cb = $('button', 'sb-btn sm', '📋 Chép link'); cb.type = 'button'; cb.title = 'Chép link + Gmail đăng nhập để gửi Zalo cho ' + x.email; cb.addEventListener('click', () => copy(x.email)); const sp2 = $('div'); sp2.style.flex = '1'; li.insertBefore(sp2, null); li.append(rl, cb); const del = $('button', 'sb-btn ghost sm', '✕ Cắt quyền'); del.type = 'button'; del.addEventListener('click', async () => { del.disabled = true; show(await api('POST', { s: S.id, email: x.email, off: true })); toast('Đã cắt quyền ' + x.email); }); li.append(del); ul.append(li); }); };
      f.addEventListener('submit', async e => { e.preventDefault(); const v = em.value.trim(); if (!v) return em.focus(); ad.disabled = true; const r = await api('POST', { s: S.id, email: v, role: nr.value }); ad.disabled = false; if (r.ok) { em.value = ''; toast('👥 Đã chia sẻ cho ' + v.toLowerCase() + ' – bấm 📋 Chép link để gửi Zalo'); } show(r); });
      st.textContent = '⏳ Đang tải…'; api('GET').then(show);
    }, () => {}, 'Đóng').row.querySelector('.ghost').style.display = 'none';
  }
  function acctBtn() {
    const a = A();
    if (!a.token && !a.email) { const b = $('button', 'sb-btn sm sb-login', '🔐 Đăng nhập Google'); b.type = 'button'; b.title = 'Lưu dữ liệu theo tài khoản Google – máy tính, điện thoại cùng cập nhật, không mất dữ liệu';
      b.addEventListener('click', () => chrome.tabs.create({ url: LOGIN_URL + '?ext=' + chrome.runtime.id })); return b; }
    const b = $('button', 'sb-btn ghost sm sb-acct' + (a.err ? ' err' : ''), (a.err ? '⚠ ' : '☁️ ') + String(a.email || '').replace(/@gmail\.com$/, '') + (a.at && !a.err ? ' · ✓' + hm(a.at) : ''));
    b.type = 'button'; b.title = a.err ? 'Đồng bộ lỗi: ' + a.err : 'Đã đồng bộ theo tài khoản ' + a.email; b.addEventListener('click', acctDlg); return b;
  }
  function acctDlg() {
    const a = A();
    const D = dialog('☁️ Tài khoản & đồng bộ', b => {
      b.append($('p', 'sb-p', 'Dữ liệu Công trình lưu theo tài khoản Google. Máy tính (HaoHao) và điện thoại (' + LOGIN_URL.replace('https://', '') + ') cùng đăng nhập là cùng xem, cùng sửa – tự đồng bộ vài giây sau mỗi lần sửa. Hai nơi sửa cùng lúc thì tự gộp từng dòng, không đè mất.'));
      const k = $('div', 'sb-kpis'); k.append(kpi('Tài khoản', a.email || '—'), kpi('Đồng bộ lần cuối', a.at ? new Date(a.at).toLocaleString('vi-VN') : 'chưa', a.err ? '⚠ ' + a.err : '', a.err ? 'bad' : 'good')); b.append(k);
      const row = $('div', 'sb-row');
      const now = $('button', 'sb-btn sm', '🔄 Đồng bộ ngay'); now.type = 'button';
      now.addEventListener('click', async () => { now.disabled = true; now.textContent = '⏳ Đang đồng bộ…'; const r = WEB ? await window.SB_SYNC_NOW() : await chrome.runtime.sendMessage({ type: 'sb-sync-now' }).catch(e => ({ ok: false, err: String(e) })); now.disabled = false; now.textContent = '🔄 Đồng bộ ngay'; toast(r && r.ok ? '✅ Đã đồng bộ' : '⚠ ' + ((r && r.err) || 'Lỗi')); D.close(); render(true); });
      const out = $('button', 'sb-btn ghost sm', 'Đăng xuất'); out.type = 'button'; out.title = 'Dữ liệu trên máy này vẫn giữ nguyên';
      out.addEventListener('click', async () => { if (WEB) window.SB_LOGOUT(); else { await chrome.runtime.sendMessage({ type: 'sb-logout' }).catch(() => {}); toast('Đã đăng xuất – dữ liệu trên máy này vẫn còn'); } D.close(); });
      row.append(now, out); b.append(row);
      if (a.err && /đăng nhập/.test(a.err) && !WEB) { const lg = $('button', 'sb-btn sm', '🔐 Đăng nhập lại'); lg.type = 'button'; lg.addEventListener('click', () => chrome.tabs.create({ url: LOGIN_URL + '?ext=' + chrome.runtime.id })); b.append(lg); }
    }, () => {}, 'Đóng');
    D.row.querySelector('.ghost').style.display = 'none';
  }
  // 🤖 V1.2.6: bot Zalo – gửi Tổng quan mỗi ngày (sitebot.js chạy nền)
  let botCfg = {};
  chrome.storage.local.get('siteBot').then(r => { botCfg = r.siteBot || {}; if (!RO && !botCfg.v1515) { if (!botCfg.alertTime || botCfg.alertTime === '16:00') { botCfg.alertTime = '08:00'; botCfg.lastAlert = ''; } botCfg.v1515 = 1; chrome.storage.local.set({ siteBot: botCfg }).catch(() => {}); } if (ready) render(); }).catch(() => {});   // V1.5.15: cảnh báo 8h
  const bgMsg = m => chrome.runtime.sendMessage(m).catch(e => ({ ok: false, err: String(e.message || e) }));
  function botDlg() {
    const c = { token: '', chatId: '', chatName: '', time: '07:00', on: true, cmd: true, ...botCfg };
    const saveBot = async p => { Object.assign(c, p); const { siteBot: o = {} } = await chrome.storage.local.get('siteBot'); botCfg = { ...o, ...c }; await chrome.storage.local.set({ siteBot: botCfg }); };
    const D = dialog('🤖 Bot Zalo – Tổng quan mỗi ngày', b => {
      const st = $('ol', 'sb-ol sb-botsteps');
      const li1 = $('li'); const a = $('a', '', 'bot.zaloplatforms.com'); a.href = 'https://bot.zaloplatforms.com'; a.target = '_blank'; a.rel = 'noopener';
      li1.append('Mở ', a, ', đăng nhập Zalo → ', $('b', '', 'Tạo bot'), ' → chép ', $('b', '', 'Bot Token'), ' dán vào ô dưới.');
      const li2 = $('li'); li2.append('Mở Zalo trên điện thoại, tìm bot vừa tạo, nhắn ', $('b', '', 'hi'), ' (muốn gửi vào nhóm thì thêm bot vào nhóm rồi nhắn trong nhóm).');
      const li3 = $('li'); li3.append('Bấm ', $('b', '', '🔗 Kết nối'), ' – HaoHao tự nhận cuộc trò chuyện.');
      st.append(li1, li2, li3); b.append(st);
      const g = $('div', 'sb-fg');
      const tk = $('input', 'sb-in'); tk.type = 'password'; tk.value = c.token || ''; tk.placeholder = '123456789:AbCdEf…'; tk.autocomplete = 'off'; tk.setAttribute('aria-label', 'Bot Token');
      const show = $('button', 'sb-btn ghost sm', '👁'); show.type = 'button'; show.title = 'Hiện / ẩn token'; show.addEventListener('click', () => { tk.type = tk.type === 'password' ? 'text' : 'password'; });
      const tw = $('div', 'sb-row'); tk.style.flex = '1'; tw.append(tk, show);
      g.append(lab('Bot Token', tw, true));
      const linkSt = $('div', 'sb-note'), setLink = () => { linkSt.textContent = c.chatId ? '✅ Đã kết nối: ' + (c.chatName || 'Zalo') + ' (mã ' + c.chatId + ')' : 'Chưa kết nối cuộc trò chuyện nào'; };
      setLink();
      const lk = $('button', 'sb-btn sm', '🔗 Kết nối'); lk.type = 'button';
      lk.addEventListener('click', async () => {
        const token = tk.value.trim(); if (!/^\d+:.+/.test(token)) { toast('Token có dạng 123456789:chuỗi-ký-tự'); return tk.focus(); }
        lk.disabled = true; lk.textContent = '⏳ Kiểm tra token…';
        const ck = await bgMsg({ type: 'sb-bot-check', token });
        if (!ck || !ck.ok) { lk.disabled = false; lk.textContent = '🔗 Kết nối'; linkSt.textContent = '⚠ ' + ((ck && ck.err) || 'Không gọi được Zalo'); return; }
        lk.textContent = '⏳ Đang chờ tin nhắn "hi" (≤ 50 giây)…'; linkSt.textContent = 'Bot: ' + ck.name + ' – giờ mở Zalo nhắn "hi" cho bot';
        const r = await bgMsg({ type: 'sb-bot-link', token });
        lk.disabled = false; lk.textContent = '🔗 Kết nối';
        if (r && r.ok) { await saveBot({ token, chatId: r.chatId, chatName: (r.group ? 'Nhóm · ' : '') + (r.chatName || ck.name), on: true }); setLink(); toast('✅ Đã kết nối Zalo – bot vừa gửi lời chào'); render(true); }
        else linkSt.textContent = '⚠ ' + ((r && r.err) || 'Không kết nối được');
      });
      const lr = $('div', 'sb-row'); lr.append(lk); g.append(lab('Cuộc trò chuyện nhận tin', linkSt, true), lr);
      const tm = $('input', 'sb-in'); tm.type = 'time'; tm.value = c.time || '07:00'; tm.setAttribute('aria-label', 'Giờ gửi');
      const on = $('input', 'sb-chk'); on.type = 'checkbox'; on.checked = c.on !== false; on.style.margin = '6px 0';
      const cm = $('input', 'sb-chk'); cm.type = 'checkbox'; cm.checked = c.cmd !== false; cm.style.margin = '6px 0';
      const at = $('input', 'sb-in'); at.type = 'time'; at.value = c.alertTime || '08:00'; at.setAttribute('aria-label', 'Giờ cảnh báo');
      const pt = $('input', 'sb-in'); pt.type = 'time'; pt.value = c.planTime || '14:00'; pt.setAttribute('aria-label', 'Giờ gửi kế hoạch ngày mai');
      const po = $('input', 'sb-chk'); po.type = 'checkbox'; po.checked = c.planOn !== false; po.style.margin = '6px 0';
      const wd = $('select', 'sb-in'); [['1', 'Thứ 2'], ['2', 'Thứ 3'], ['3', 'Thứ 4'], ['4', 'Thứ 5'], ['5', 'Thứ 6'], ['6', 'Thứ 7'], ['0', 'Chủ nhật']].forEach(([v, l]) => { const o = $('option', '', l); o.value = v; wd.append(o); }); wd.value = String(c.wkDay >= 0 ? c.wkDay : 6); wd.setAttribute('aria-label', 'Ngày gửi kế hoạch tuần');   // V1.5.18
      const wt = $('input', 'sb-in'); wt.type = 'time'; wt.value = c.wkTime || '08:00'; wt.setAttribute('aria-label', 'Giờ gửi kế hoạch tuần');
      const wo = $('input', 'sb-chk'); wo.type = 'checkbox'; wo.checked = c.wkOn !== false; wo.style.margin = '6px 0';
      const wr = $('div', 'sb-row'); wr.append(wd, wt);
      const ao = $('input', 'sb-chk'); ao.type = 'checkbox'; ao.checked = c.alertOn !== false; ao.style.margin = '6px 0';
      const rz = $('input', 'sb-chk'); rz.type = 'checkbox'; rz.checked = c.remindZalo !== false; rz.style.margin = '6px 0';
      g.append(lab('⏰ Nhắc Todo & nhắc nhở qua Zalo (cả khi tắt máy)', rz),
        lab('Giờ gửi tổng quan', tm), lab('Bật gửi tự động', on), lab('Trả lời lệnh tq / hn / vd / cb', cm), lab('🚨 Giờ cảnh báo chậm tiến độ', at), lab('Bật cảnh báo chậm tiến độ', ao), lab('🗓️ Giờ gửi kế hoạch ngày mai', pt), lab('Bật gửi kế hoạch ngày mai', po), lab('📅 Gửi kế hoạch tuần tới vào', wr), lab('Bật gửi kế hoạch tuần', wo));
      b.append(g);
      const sl = $('div', 'sb-fl', 'Công trình được gửi'); const sw = $('div', 'sb-chips');
      data.sites.forEach(S => { const l = $('label', 'sb-chip on'), x = $('input'); x.type = 'checkbox'; x.checked = !S.botOff; x.style.marginRight = '6px'; l.classList.toggle('on', x.checked);
        x.addEventListener('change', () => { S.botOff = !x.checked; l.classList.toggle('on', x.checked); save(); }); l.append(x, (S.code ? S.code + ' · ' : '') + S.name); sw.append(l); });
      if (data.sites.length) b.append(sl, sw);
      const act = $('div', 'sb-row'); act.style.marginTop = '12px';
      const pv = $('button', 'sb-btn ghost sm', '👀 Xem trước tin nhắn'); pv.type = 'button';
      const pre = $('pre', 'sb-pre'); pre.hidden = true;
      pv.addEventListener('click', async () => { const r = await bgMsg({ type: 'sb-bot-preview' }); pre.textContent = (r && r.text) || (r && r.err) || ''; pre.hidden = false; });
      const ts = $('button', 'sb-btn ghost sm', '📨 Gửi thử ngay'); ts.type = 'button';
      ts.addEventListener('click', async () => {
        if (!c.chatId) return toast('Bấm 🔗 Kết nối trước');
        await saveBot({ token: tk.value.trim() || c.token, time: tm.value || '07:00', on: on.checked, cmd: cm.checked });
        ts.disabled = true; ts.textContent = '⏳ Đang gửi…'; const r = await bgMsg({ type: 'sb-bot-test' }); ts.disabled = false; ts.textContent = '📨 Gửi thử ngay';
        toast(r && r.ok ? '📨 Đã gửi ' + r.n + ' tin vào Zalo' : '⚠ ' + ((r && r.err) || 'Gửi lỗi'));
      });
      act.append(pv, ts); b.append(act, pre);
      if (c.err) b.append($('div', 'sb-note bad', '⚠ Lần gửi gần nhất lỗi: ' + c.err));
      b.append($('div', 'sb-note', '💡 Đã đăng nhập Google và tích "⏰ Nhắc Todo & nhắc nhở qua Zalo" thì máy chủ HaoHao tự gửi tổng quan + cảnh báo đúng giờ, kể cả khi tắt máy. Lệnh nhắn bot (tq, xong, them…) được trả lời khi có 1 máy đang mở HaoHao. Token lưu trên máy này và máy chủ HaoHao (để tự gửi).'));
      D_on = () => ({ token: tk.value.trim(), time: tm.value || '07:00', on: on.checked, cmd: cm.checked, alertTime: at.value || '08:00', alertOn: ao.checked, planTime: pt.value || '14:00', planOn: po.checked, wkDay: +wd.value, wkTime: wt.value || '08:00', wkOn: wo.checked, remindZalo: rz.checked });
    }, async () => {
      const p = D_on(); if (p.token !== c.token) Object.assign(p, { chatId: '', chatName: '' }); if (p.time !== c.time) p.last = ''; if (p.alertTime !== c.alertTime) p.lastAlert = ''; if (p.planTime !== c.planTime) p.lastPlan = ''; if (p.wkTime !== c.wkTime || p.wkDay !== c.wkDay) p.lastWk = '';
      if (p.token !== c.token && c.token) toast('Đổi token → cần 🔗 Kết nối lại');
      await saveBot(p); render(true); if (p.on && c.chatId) toast('🤖 Bot gửi: tổng quan ' + p.time + (p.alertOn ? ' · cảnh báo ' + p.alertTime : '') + (p.planOn ? ' · kế hoạch ngày mai ' + p.planTime : '') + ' mỗi ngày' + (p.wkOn ? ' · kế hoạch tuần ' + (p.wkDay ? 'T' + (p.wkDay + 1) : 'CN') + ' ' + p.wkTime : ''));
    });
    void D;
  }
  let D_on = () => ({});
  function backup() {
    const b = new Blob([JSON.stringify({ app: 'HaoHao SITE BRAIN', at: new Date().toISOString(), data }, null, 1)], { type: 'application/json' });
    const a = $('a'); a.href = URL.createObjectURL(b); a.download = 'SITE-BRAIN-' + today() + '.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    data.lastBackup = today(); save(); toast('💾 Đã tải file sao lưu – cất vào thư mục 00_QUAN_LY_CHUNG');
  }
  function restore() {
    const i = $('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.addEventListener('change', async () => {
      try { const j = JSON.parse(await i.files[0].text()), d = j.data || j; if (!Array.isArray(d.sites)) throw 0;
        dialog('📂 Khôi phục dữ liệu', b => b.append($('p', 'sb-p', 'File có ' + d.sites.length + ' công trình (' + (j.at ? 'sao lưu ' + new Date(j.at).toLocaleString('vi-VN') : '') + '). Dữ liệu hiện tại sẽ được thay bằng file này.')),
          () => { data = d; data.sites.forEach(fix); if (!site()) data.cur = data.sites[0] ? data.sites[0].id : null; save(); render(true); toast('✅ Đã khôi phục'); }, 'Khôi phục');
      } catch { toast('⚠ File không đúng dạng sao lưu SITE BRAIN'); }
    });
    i.click();
  }
  function welcome(W) {
    const c = $('div', 'sb-welcome');
    c.append($('div', 'sb-wico', '🏗️'), $('h1', '', 'SITE BRAIN – bộ não thứ hai của Chỉ huy trưởng'),
      $('p', '', 'Mở ra là biết ngay: công trình đang ở giai đoạn nào, có chậm không, hôm nay làm gì, tổ đội nào đang làm, vật tư cần chuẩn bị, tiền đang ra sao và vấn đề nào chưa xử lý.'));
    const b = $('button', 'sb-btn', '＋ Tạo công trình đầu tiên'); b.type = 'button'; b.addEventListener('click', () => infoDlg(newSite(''), true));
    c.append(b, $('small', '', 'Dữ liệu lưu ngay trên máy anh (trong Chrome). Nhớ bấm 💾 Sao lưu định kỳ.')); W.append(c);
  }

  // ---------- 📊 TỔNG QUAN ----------
  function dash(W, S) {
    const d = today(), pr = progress(S), late = pr.tt - pr.kh;
    const top = $('div', 'sb-hero');
    const t1 = $('div', 'sb-heromain');
    t1.append($('div', 'sb-code', (S.code || '') + (S.owner ? ' · CĐT ' + S.owner : '') + (S.addr ? ' · ' + S.addr : '')), $('h1', '', S.name));
    const dl = S.end ? days(d, S.end) : null, ds = S.start ? days(S.start, d) : null;
    t1.append($('div', 'sb-sub', (ds != null && ds >= 0 ? 'Ngày thi công thứ ' + (ds + 1) : 'Chưa khởi công') + (dl != null ? ' · ' + (dl >= 0 ? 'còn ' + dl + ' ngày tới hạn hoàn thành ' + fdFull(S.end) : 'đã quá hạn hoàn thành ' + (-dl) + ' ngày') : '')));
    top.append(t1);
    const ring = $('div', 'sb-ring'); ring.style.setProperty('--p', pr.tt); ring.style.setProperty('--k', pr.kh);
    ring.append($('b', '', pr.tt + '%'), $('small', '', 'thực tế · KH ' + pr.kh + '%')); top.append(ring); W.append(top);
    alertBox(W, S, 'dash');

    const g = $('div', 'sb-grid');
    // 1. giai đoạn
    { const c = card('1 · Đang ở giai đoạn nào?'); const run = S.plan.filter(p => num(p.pct) < 100 && p.s && p.s <= d);
      c.append($('div', 'sb-big', S.phase || (run[0] && run[0].g) || 'Chưa đặt'));
      const ph = $('div', 'sb-phases'); [...new Set(S.plan.map(p => p.g || p.t))].forEach(gn => { const P = S.plan.filter(p => (p.g || p.t) === gn), w = P.reduce((a, p) => a + dur(p), 0) || 1, pc = Math.round(P.reduce((a, p) => a + num(p.pct) * dur(p), 0) / w);
        const it = $('div', 'sb-ph' + (pc >= 100 ? ' ok' : gn === S.phase ? ' cur' : '')); it.title = gn + ' · ' + pc + '%'; it.append($('span', '', gn), bar(pc, pc >= 100 ? 'ok' : '')); ph.append(it); });
      c.append(ph); g.append(c); }
    // 2. tiến độ
    { const c = card('2 · Tiến độ có chậm không?', late < -5 ? 'warn' : '');
      const lt = slowItems(S);
      c.append($('div', 'sb-big ' + (late < -5 ? 'bad' : lt.length ? 'warn' : 'good'), late < -5 ? 'Chậm ' + (-late) + '% so với kế hoạch' : (late > 5 ? 'Vượt ' + late + '% kế hoạch' : 'Tổng thể đúng kế hoạch') + (lt.length ? ' · ' + [lt.filter(p => pState(p)[0] === 'late').length ? lt.filter(p => pState(p)[0] === 'late').length + ' hạng mục chậm' : '', lt.filter(p => pState(p)[0] === 'warn').length ? lt.filter(p => pState(p)[0] === 'warn').length + ' hạng mục tới ngày làm' : ''].filter(Boolean).join(' · ') : ''))); if (lt.length) { const u = $('ul', 'sb-list'); lt.slice(0, 4).forEach(p => { const li = $('li'); li.append($('span', '', plab(p)), $('b', pState(p)[0] === 'late' ? 'bad' : 'warnt', pState(p)[1])); u.append(li); }); c.append(u); }
      const ms = S.plan.filter(p => p.mile && num(p.pct) < 100 && p.e).sort((a, b) => a.e < b.e ? -1 : 1)[0];
      if (ms) c.append($('div', 'sb-note', '🏁 Mốc nghiệm thu gần nhất: ' + ms.t + ' – ' + fdFull(ms.e) + (days(d, ms.e) >= 0 ? ' (còn ' + days(d, ms.e) + ' ngày)' : ' (đã quá ' + days(ms.e, d) + ' ngày)')));
      g.append(c); }
    // 3. hôm nay
    { const T = S.tasks.filter(t => t.st !== 'done' && (taskLate(t) || t.due === d || t.st === 'doing')).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1);
      const c = card('3 · Hôm nay cần làm gì?', 'wide'); const nl = S.tasks.filter(taskLate).length;
      c.querySelector('h3').append($('em', nl ? 'bad' : '', T.length + ' việc' + (nl ? ' · ' + nl + ' quá hạn' : '')));
      const u = $('ul', 'sb-list');
      T.slice(0, 8).forEach(t => { const li = $('li'), ck = $('input', 'sb-chk'); ck.type = 'checkbox'; ck.setAttribute('aria-label', 'Xong'); ck.disabled = RO;
        ck.addEventListener('change', () => { t.st = 'done'; t.doneAt = d; todoPush(t, true); save(); render(true); toast('✓ Xong: ' + t.t); });
        const tx = $('span', '', (t.pri === 'cao' ? '🔴 ' : '') + (t.t || '(chưa có tên)')); li.append(ck, catTag(t.cat), tx, $('small', '', [t.who, t.due ? (taskLate(t) ? 'trễ ' + days(t.due, d) + ' ngày' : t.due === d ? 'hôm nay' : fd(t.due)) : ''].filter(Boolean).join(' · ')));
        if (taskLate(t)) li.classList.add('late'); u.append(li); });
      if (!T.length) u.append($('li', 'sb-none', 'Không có việc tới hạn hôm nay 👍'));
      c.append(u); const q = quickAdd(S, 'Thêm việc cho hôm nay… (Enter)', d); c.append(q); c.style.order = 4; g.append(c); }
    // 4. nhân lực
    { const L = S.logs.find(l => l.d === d), c = card('4 · Tổ đội nào đang làm, đủ người không?');
      if (L) { c.append($('div', 'sb-big', (bchOf(L) + crewOf(L)) + ' người hôm nay'), $('div', 'sb-note', qsTxt(L)));
        const u = $('ul', 'sb-list'); S.teams.forEach(tm => { const v = num((L.crew || {})[tm.id]); if (v) { const li = $('li'); li.append($('span', '', tm.name + (tm.scope ? ' – ' + tm.scope : '')), $('b', '', v + ' người')); u.append(li); } });
        if (num(L.other)) { const li = $('li'); li.append($('span', '', 'Công nhật'), $('b', '', num(L.other) + ' người')); u.append(li); } c.append(u); }
      else { c.append($('div', 'sb-big muted', 'Chưa điểm danh hôm nay')); if (!RO) { const b = $('button', 'sb-btn sm', '📋 Báo cáo ngày hôm nay'); b.type = 'button'; b.addEventListener('click', () => { openLog(S, d); }); c.append(b); } }
      if (!S.teams.length) c.append($('div', 'sb-note', 'Chưa có tổ đội – thêm ở mục 👷 Nhân lực.'));
      c.style.order = 3; g.append(c); }
    // 5. vật tư – V2.2.61: theo kiểm soát vật tư (dự trù tầng × tiến độ 7 ngày tới) so với kho → thiếu thì báo, 🔔 đưa sang Todo HaoHao để nhắc
    { const N = vtNeed(S, d), c = card('5 · Vật tư nào cần chuẩn bị?', N.some(x => x.thieu > 0) ? 'warn' : ''), Z = N.filter(x => x.thieu > 0);
      c.querySelector('h3').append($('em', Z.length ? 'bad' : '', Z.length ? Z.length + ' loại thiếu cho 7 ngày tới' : ''));
      const u = $('ul', 'sb-list sb-vtneed'); S.vtrem = Array.isArray(S.vtrem) ? S.vtrem : [];
      Z.forEach(x => { const li = $('li', 'late'), nm = $('span', '', x.m.name); nm.append($('small', '', 'cần ' + vtFmt(x.need) + ' ' + x.m.unit + ' đến ' + fdFull(addD(d, 7)) + ' · kho ' + (x.tonTay ? 'kiểm kê ' : '≈ ') + vtFmt(x.kho)));
        const r = S.vtrem.find(z => z.id === x.k) || { id: x.k }, txt = '🧱 Đặt ' + x.m.name + ': thiếu ' + vtFmt(x.thieu) + ' ' + x.m.unit + ' cho 7 ngày tới (cần ' + vtFmt(x.need) + ', kho ' + vtFmt(x.kho) + ')';
        const bl = $('b', 'bad', 'thiếu ' + vtFmt(x.thieu) + ' ' + x.m.unit); li.append(nm, bl);
        if (!RO && !GL()) { const on = !!todoOf(r), bt = $('button', 'sb-btn sm' + (on ? '' : ' ghost'), on ? '🔔 Đang nhắc' : '🔔 Nhắc'); bt.type = 'button'; bt.title = on ? 'Bấm để bỏ nhắc trong Todo HaoHao' : 'Đưa sang Todo HaoHao – nhắc 7:30 + báo Zalo';
          bt.addEventListener('click', () => { if (!S.vtrem.includes(r)) S.vtrem.push(r); if (!todoOf(r)) r.due = new Date().getHours() < 7 ? d : addD(d, 1); remind(r, txt, S); }); li.append(bt); }
        u.append(li); });
      if (!N.length) u.append($('li', 'sb-none', 'Chưa có dự trù vật tư – nạp ở tab 🧱 Vật tư'));
      else if (!Z.length) u.append($('li', 'sb-none', 'Đủ vật tư cho 7 ngày tới 👍'));
      // V2.2.62: nhắc nhanh – gõ tên vật tư + ngày → 🔔 đưa sang Todo HaoHao (nhắc 7:30 ngày đó + Zalo)
      S.vtq = Array.isArray(S.vtq) ? S.vtq : []; S.vtq = S.vtq.filter(r => todoOf(r) && !todoOf(r).done);
      S.vtq.forEach(r => { const li = $('li', 'sb-vtq'), nm = $('span', '', '🔔 ' + r.t); nm.append($('small', '', 'nhắc 7:30 ngày ' + fdFull(r.due)));
        li.append(nm, $('b', r.due < d ? 'bad' : '', r.due < d ? 'quá ' + days(r.due, d) + ' ngày' : r.due === d ? 'hôm nay' : 'còn ' + days(d, r.due) + ' ngày'));
        if (!RO && !GL()) { const x = $('button', 'sb-rpx', '✕'); x.type = 'button'; x.title = 'Bỏ nhắc'; x.setAttribute('aria-label', 'Bỏ nhắc ' + r.t); x.addEventListener('click', () => { S.vtq.splice(S.vtq.indexOf(r), 1); remind(r, r.t, S); }); li.append(x); }
        u.append(li); });
      if (!RO && !GL()) { const qa = $('li', 'sb-vtqa'), ti = $('input', 'sb-in'), di = $('input', 'sb-in'), bt = $('button', 'sb-btn sm', '🔔 Nhắc');
        ti.type = 'text'; ti.placeholder = '＋ Vật tư cần nhắc… (vd: Đặt 20 tấn xi măng)'; ti.setAttribute('aria-label', 'Vật tư cần nhắc'); ti.setAttribute('list', 'sb-vtdl'); ti.autocomplete = 'off';
        di.type = 'date'; di.value = addD(d, 1); di.setAttribute('aria-label', 'Ngày nhắc'); bt.type = 'button';
        const go = () => { const t = ti.value.trim(); if (!t) { ti.focus(); return toast('Gõ tên vật tư cần nhắc'); } const r = { id: uid(), t, due: di.value || addD(d, 1) }; S.vtq.push(r); remind(r, '🧱 ' + t, S); };
        bt.addEventListener('click', go); ti.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        qa.append(ti, di, bt); u.append(qa);
        if (S.vtdt && S.vtdt.mats && !document.getElementById('sb-vtdl')) { const dl = $('datalist'); dl.id = 'sb-vtdl'; S.vtdt.mats.forEach(m => { const op = $('option'); op.value = m.name; dl.append(op); }); c.append(dl); } }
      if (N.length) { const lk = $('button', 'sb-btn ghost sm', '🧱 Xem kiểm soát vật tư'); lk.type = 'button'; lk.addEventListener('click', () => { tab = 'mat'; render(true); }); c.append(u, lk); } else c.append(u);
      c.style.order = 5; g.append(c); }
    // 6. chi phí
    { const B = S.budget.reduce((a, b) => a + num(b.est), 0) || num(S.value), C = spent(S), I = S.incomes.reduce((a, x) => a + num(x.amt), 0), debt = S.costs.filter(x => !x.paid).reduce((a, x) => a + num(x.amt), 0);
      const c = card('6 · Chi phí và dòng tiền ra sao?', C > B && B ? 'warn' : '');
      const k = $('div', 'sb-kpis'); k.append(kpi('Đã chi', short(C), B ? Math.round(C / B * 100) + '% dự toán' : 'chưa có dự toán', C > B && B ? 'bad' : ''), kpi('Đã thu', short(I), num(S.value) ? Math.round(I / num(S.value) * 100) + '% giá trị HĐ' : ''), kpi('Dòng tiền', short(I - C), I - C < 0 ? 'đang ứng tiền' : 'dương', I - C < 0 ? 'bad' : 'good'), kpi('Còn nợ', short(debt), 'chi chưa trả', debt ? 'warn' : ''));
      c.append(k); if (B) c.append(bar(C / B * 100, C > B ? 'bad' : '')); c.style.order = 6; c.classList.add('span2'); g.append(c); }
    // 7. vấn đề – V2.2.61: bỏ khỏi Tổng quan (anh Nhật 30/12)
    g.classList.add('dash'); W.append(g);
    if (!RO && (!data.lastBackup || days(data.lastBackup, d) > 7)) { const n = $('div', 'sb-remind'); n.append($('span', '', '💾 ' + (data.lastBackup ? 'Đã ' + days(data.lastBackup, d) + ' ngày chưa sao lưu.' : 'Chưa sao lưu lần nào.') + ' Dữ liệu chỉ nằm trong Chrome máy này.')); const b = $('button', 'sb-btn sm', 'Sao lưu ngay'); b.type = 'button'; b.addEventListener('click', backup); n.append(b); W.append(n); }
  }
  function quickAdd(S, ph, due) {
    if (RO) return $('div');
    const f = $('form', 'sb-quick'), i = $('input', 'sb-in'); i.placeholder = ph; i.setAttribute('aria-label', ph);
    const who = $('input', 'sb-in who'); who.placeholder = 'Người làm'; who.setAttribute('aria-label', 'Người phụ trách'); who.setAttribute('list', 'sb-people'); who.autocomplete = 'off';
    who.value = data.lastWho && !(data.peopleOff || []).includes(data.lastWho) ? data.lastWho : ''; whoAll(who);   // V1.5.5: mặc định người chọn lần gần nhất · V2.2.2: bấm vào hiện đủ danh sách
    const dl = $('button', 'sb-btn ghost sm sb-pplbtn', '⚙️'); dl.type = 'button'; dl.title = 'Danh sách tên người (xoá tên gõ nhầm)'; dl.setAttribute('aria-label', 'Danh sách tên người'); dl.addEventListener('click', () => peopleDlg(S));
    const b = $('button', 'sb-btn sm', '＋'); b.type = 'submit'; b.setAttribute('aria-label', 'Thêm việc');
    const ct = $('select', 'sb-in cat'); ct.setAttribute('aria-label', 'Bộ phận'); catList().forEach(([v, l]) => { const o = $('option', '', l); o.value = v; ct.append(o); }); { const o = $('option', '', '＋ Thêm bộ phận…'); o.value = NEWCAT; ct.append(o); } ct.value = flt.cat && flt.cat !== 'all' ? flt.cat : catDef();
    ct.addEventListener('change', () => { if (ct.value !== NEWCAT) return; ct.value = catDef(); addCat(id => { flt.cat = id; render(true); setTimeout(() => { const q = root.querySelector('.sb-quick input'); if (q) q.focus(); }, 0); }); });
    const pr = $('select', 'sb-in pri'); pr.setAttribute('aria-label', 'Ưu tiên'); PRI.forEach(([v, l]) => { const o = $('option', '', l); o.value = v; pr.append(o); }); pr.value = 'tb';
    f.append(i, ct, pr, who, b, dl);
    f.addEventListener('submit', e => { e.preventDefault(); if (!i.value.trim()) return i.focus(); rememberWho(who.value); S.tasks.push({ id: uid(), t: i.value.trim(), who: who.value.trim(), due: due || '', pri: pr.value, cat: ct.value, st: 'todo', at: today() }); save(); i.value = ''; render(true); setTimeout(() => { const q = root.querySelector('.sb-quick input'); if (q) q.focus(); }, 0); toast('＋ Đã thêm việc'); });
    return f;
  }

  // ---------- 📅 TIẾN ĐỘ ----------
  function plan(W, S) {
    const pr = progress(S);
    alertBox(W, S, 'plan');
    sec(W, '📅 Kế hoạch & tiến độ', 'Nhập hạng mục theo giai đoạn – kế hoạch tự tính theo ngày, anh chỉ cần cập nhật % thực tế');
    const k = $('div', 'sb-kpis'); k.append(kpi('Kế hoạch đến hôm nay', pr.kh + '%'), kpi('Thực tế', pr.tt + '%', '', pr.tt + 5 < pr.kh ? 'bad' : 'good'), kpi('Chênh lệch', (pr.tt - pr.kh > 0 ? '+' : '') + (pr.tt - pr.kh) + '%', pr.tt + 5 < pr.kh ? 'đang chậm' : 'ổn', pr.tt + 5 < pr.kh ? 'bad' : ''), kpi('Mốc nghiệm thu', S.plan.filter(p => p.mile && num(p.pct) >= 100).length + '/' + S.plan.filter(p => p.mile).length, 'đã đạt'));
    if (!RO && !WEB) { const bar = $('div', 'sb-row'), im = $('button', 'sb-btn sm', '📥 Nạp tiến độ từ Excel'); im.type = 'button'; im.title = 'Chọn file tiến độ thi công (.xlsx, cột TT · CÔNG VIỆC · NHÂN CÔNG · … · BẮT ĐẦU · SỐ NGÀY · KẾT THÚC) – thay ngày theo file mới, giữ % thực tế và ghi chú của việc trùng tên'; im.addEventListener('click', () => planImport(S)); bar.append(im); W.append(bar); }
    W.append(k);
    W.append(planTable(S));
    gantt(W, S);
  }
  // V2.2.36: 📥 NẠP TIẾN ĐỘ TỪ EXCEL (vd 261121_TIEN_DO_POLARIS_R12.xlsx, sheet TĐ HOP DONG) – A/B… = phần · I/II/1/2 (không có nhân công) = nhóm · còn lại = công việc
  function planParse(wb) {
    const nm = x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim(), up = x => nm(x).toUpperCase();
    const dt = v => { if (v == null || v === '') return ''; if (typeof v === 'number') return ymd(new Date(Math.round((v - 25569) * 86400000) + new Date().getTimezoneOffset() * 60000)); const m = String(v).match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); return ''; };
    for (const n of wb.SheetNames) {
      const a = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' });
      const hi = a.findIndex(r => up(r[0]) === 'TT' && /CÔNG VIỆC|HẠNG MỤC|NỘI DUNG/.test(up(r[1])) && r.some(c => /BẮT ĐẦU/.test(up(c)))); if (hi < 0) continue;
      const H = a[hi], ci = re => H.findIndex(c => re.test(up(c))), cS = ci(/BẮT ĐẦU/), cE = ci(/KẾT THÚC/), cN = ci(/SỐ NGÀY/), cW = ci(/NHÂN CÔNG/); if (cS < 0) continue;
      const out = []; let sec = '', gn = '', g = '';
      for (let i = hi + 1; i < a.length; i++) { const r = a[i], tt = nm(r[0]), t = nm(r[1]); if (!t || /^(TỔNG TIẾN ĐỘ|GHI CHÚ)/i.test(t)) continue;
        let s0 = dt(r[cS]), e0 = cE >= 0 ? dt(r[cE]) : ''; const nd = cN >= 0 ? +r[cN] : 0; if (!s0 || s0 < '2000') continue; if (!e0 && nd > 0) e0 = addD(s0, nd - 1); if (!e0) e0 = s0;
        const roman = /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)$/.test(tt), noCrew = cW < 0 || r[cW] === '' || r[cW] == null;
        if (!roman && /^[A-Z]$/.test(tt)) { sec = tt + '|' + t; gn = ''; g = ''; continue; }
        if (roman || (tt && noCrew && /^\d+$/.test(tt))) { gn = tt; g = t; continue; }
        out.push({ sec, gn, g, n: tt, t, s: s0, e: e0 }); }
      if (out.length) return { sheet: n, items: out };
    }
    throw new Error('Không thấy bảng tiến độ (dòng tiêu đề TT · CÔNG VIỆC · … · BẮT ĐẦU · KẾT THÚC) trong file');
  }
  async function planImport(S) {
    const f = await new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx,.xlsm,.xls'; i.onchange = () => ok(i.files[0]); i.click(); });
    if (!f) return; toast('⏳ Đang đọc ' + f.name + '…');
    try {
      if (!window.XLSX) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'lib/xlsx/xlsx.full.min.js'; sc.onload = ok; sc.onerror = () => no(new Error('thiếu thư viện Excel')); document.head.append(sc); });
      const P = planParse(XLSX.read(await f.arrayBuffer(), { type: 'array' }));
      const K = (g, t) => (String(g || '') + '\u0001' + String(t || '')).toLowerCase().replace(/\s+/g, ' ').trim(), old = new Map(); (S.plan || []).forEach(p => { const k = K(p.g, p.t); if (!old.has(k)) old.set(k, p); });
      let keep = 0; const used = new Set();
      const L = P.items.map(x => { const o = old.get(K(x.g, x.t)); const r = { id: o && !used.has(o) ? o.id : uid(), ...x, pct: 0, mile: false }; if (o && !used.has(o)) { used.add(o); keep++; r.pct = o.pct || 0; if (o.why) r.why = o.why; if (o.mile) r.mile = true; if (o.done) r.done = o.done; } return r; });
      const lost = (S.plan || []).filter(p => !used.has(p) && (num(p.pct) > 0 || p.why));
      const msg = 'Nạp ' + L.length + ' công việc từ ' + f.name + ' (sheet ' + P.sheet + ').\n\n• ' + keep + ' việc trùng tên: giữ % thực tế + ghi chú, cập nhật ngày theo file mới.\n• ' + (L.length - keep) + ' việc mới.' + (lost.length ? '\n\n⚠ ' + lost.length + ' việc cũ đã có % / ghi chú nhưng KHÔNG có trong file mới (sẽ bỏ):\n' + lost.slice(0, 8).map(p => '  – ' + (p.g ? p.g + ' › ' : '') + p.t + ' (' + num(p.pct) + '%)').join('\n') + (lost.length > 8 ? '\n  …' : '') : '') + '\n\nThay tiến độ hiện tại bằng file này?';
      if (!confirm(msg)) return;
      S.planHist = (S.planHist || []).concat([{ at: Date.now(), src: f.name, plan: S.plan }]).slice(-3);   // giữ 3 bản cũ phòng khi cần lấy lại
      S.plan = L; S.planSrc = f.name; save(); render(true); toast('📥 Đã nạp tiến độ ' + f.name + ' – ' + L.length + ' việc (giữ % của ' + keep + ' việc)');
    } catch (e) { dialog('⚠ Chưa nạp được file', b => b.append($('p', 'sb-p', String(e && e.message || e))), () => {}, 'Đóng'); }
  }
  // V2.2.20: TUẦN THỨ MẤY của tiến độ – tuần 1 = tuần (thứ 2 → CN) có ngày bắt đầu sớm nhất trong Kế hoạch & tiến độ (giống biểu đồ)
  const projWeek = (S, x) => { const P = (S.plan || []).filter(p => p.s); if (!P.length || !x) return null; const a1 = P.reduce((m, p) => p.s < m ? p.s : m, P[0].s), mon = y => addD(y, -((new Date(y + 'T00:00').getDay() + 6) % 7)); const n = Math.floor(days(mon(a1), mon(x)) / 7) + 1; return n >= 1 ? n : null; };
  const wkLabel = (S, a, b) => { const n = projWeek(S, a); return (n ? 'Tuần ' + n + ' (' : 'Tuần (') + a.slice(8, 10) + '/' + a.slice(5, 7) + (a.slice(0, 4) !== b.slice(0, 4) ? '/' + a.slice(0, 4) : '') + ' – ' + fdFull(b) + ')'   /* V2.2.65: hết lỗi 03/01/27/2027 */; };
  // V2.2.21: hồ sơ trình duyệt ĐƯỢC DUYỆT (A / B) trong kỳ – tự đưa vào 3.2 Hồ sơ của báo cáo (ngày duyệt = ngày phản hồi của lần trình hiện tại, chưa có thì ngày trình)
  const subAppr = (S, P) => (S.subs || []).filter(x => x.st === 'A' || x.st === 'B').map(x => { const h = (x.hist || []).find(z => z.r === (+x.rev || 0)) || {}, dd = h.p || x.d || ''; return { x, dd }; })
    .filter(o => !o.dd || o.dd <= P.b).sort((a, b) => (a.dd || '') < (b.dd || '') ? -1 : 1)   // V2.2.24: hồ sơ đã chấp thuận (A / B) là hiện – không cần ngày duyệt trong kỳ (trừ hồ sơ trình sau cuối kỳ)
    .map(({ x, dd }) => ({ dd, key: subCode(S, x), txt: 'Hồ sơ ' + subCode(S, x) + ' – ' + (x.t || '') + ': ' + lbl(SST, x.st) }));
  // V2.2.27: NGHIỆM THU trong kỳ – từ Hồ sơ QA/QC (ngày trong kỳ) + mục C. Nghiệm thu của các báo cáo ngày trong kỳ (bỏ trùng)
  const qaWeek = (S, P) => { const out = [], seen = new Set(), add = t => { t = String(t || '').replace(/^[-•+–*✓\s]+/, '').trim(); const k = t.toLowerCase(); if (t && !seen.has(k)) { seen.add(k); out.push({ key: t, txt: t }); } };
    (S.qas || []).filter(x => x.d && x.d >= P.a && x.d <= P.b && String(x.t || '').trim()).sort((a, b) => a.d < b.d ? -1 : 1).forEach(x => add((lbl(QTYPE, x.type) ? lbl(QTYPE, x.type) + ': ' : '') + String(x.t).trim().split('\n')[0] + (x.res && x.res !== 'cho' ? ' – ' + lbl(QRES, x.res) : '')));
    (S.logs || []).filter(l => l.d >= P.a && l.d <= P.b).sort((a, b) => a.d < b.d ? -1 : 1).forEach(l => String(l.qa || '').split('\n').forEach(add));
    return out; };
  function gantt(W, S) {
    const P = S.plan.filter(p => p.s && p.e); if (!P.length) return;
    // V1.4.5: trục theo TUẦN (thứ 2 → chủ nhật), ghi rõ ngày của từng tuần; kéo ngang khi dài
    const a1 = P.reduce((m, p) => p.s < m ? p.s : m, P[0].s), b1 = P.reduce((m, p) => p.e > m ? p.e : m, P[0].e), d = today();
    const dow = x => (new Date(x + 'T00:00').getDay() + 6) % 7, a = addD(a1, -dow(a1)), b = addD(b1, 6 - dow(b1)), T = Math.max(7, days(a, b) + 1), NW = Math.round(T / 7), WK = 76;
    const c = card('Biểu đồ tiến độ', 'gantt'), wrap = $('div', 'sb-gwrap'), g = $('div', 'sb-gantt sb-gweek'); wrap.append(g);
    g.style.setProperty('--wk', WK + 'px'); g.style.width = 'calc(var(--glw) + ' + NW * WK + 'px)';
    const tg = $('button', 'sb-btn ghost sm sb-gtog', gantt.full ? '▴ Thu gọn theo nhóm' : '▾ Hiện chi tiết từng việc'); tg.type = 'button'; tg.addEventListener('click', () => { gantt.full = !gantt.full; render(true); });
    if (planTree(S).some(x => x.items.length > 1)) c.append(tg);
    const ax = $('div', 'sb-gax'), dm = x => x.slice(8, 10) + '/' + x.slice(5, 7);
    for (let w = 0; w < NW; w++) { const ws = addD(a, w * 7), we = addD(ws, 6), cell = $('div', 'sb-gwk' + (d >= ws && d <= we ? ' now' : '') + (w && ws.slice(5, 7) !== addD(ws, -7).slice(5, 7) ? ' mon' : ''));
      cell.style.left = w * WK + 'px'; cell.style.width = WK + 'px'; cell.append($('b', '', 'Tuần ' + (w + 1)), $('span', '', dm(ws) + '–' + dm(we)));
      cell.title = 'Tuần ' + (w + 1) + ': thứ 2 ' + fdFull(ws) + ' → chủ nhật ' + fdFull(we); ax.append(cell);
    }
    { let m = a.slice(0, 7) + '-01'; while (m <= b) { const st = m < a ? a : m, x = days(a, st) / 7 * WK; const ml = $('i', 'sb-gmo', 'Tháng ' + (+m.slice(5, 7)) + '/' + m.slice(0, 4)); ml.style.left = x + 'px'; ax.append(ml); const nd = new Date(m + 'T00:00'); nd.setMonth(nd.getMonth() + 1); m = ymd(nd); } }
    g.append($('div', 'sb-glb'), ax);
    const row = (p, lbTxt, cls, title) => { if (!p.s || !p.e) return; const lb = $('div', 'sb-glb ' + (cls || ''), lbTxt); lb.title = title || lbTxt;
      const tr = $('div', 'sb-gtr'), br = $('div', 'sb-gbar ' + pState(p)[0] + (p.mile ? ' mile' : '') + (cls ? ' ' + cls : '')), dn = $('i');
      br.style.left = days(a, p.s) / T * 100 + '%'; br.style.width = Math.max(.6, dur(p) / T * 100) + '%'; dn.style.width = Math.min(100, num(p.pct)) + '%'; br.append(dn); br.title = lb.title + ' · ' + fdFull(p.s) + ' → ' + fdFull(p.e) + ' · thực tế ' + num(p.pct) + '%';
      const dm2 = x => x.slice(8, 10) + '/' + x.slice(5, 7), L0 = days(a, p.s) / T * 100, L1 = (days(a, p.s) + dur(p)) / T * 100;
      const ls = $('span', 'sb-gd s' + (cls ? ' ' + cls : ''), dm2(p.s)), le = $('span', 'sb-gd e' + (cls ? ' ' + cls : ''), dm2(p.e)); ls.style.left = L0 + '%'; le.style.left = L1 + '%';
      const tight = days(a, p.s) / 7 * WK < 36; if (tight) le.textContent = dm2(p.s) + ' → ' + dm2(p.e);
      tr.append(...(tight ? [] : [ls]), br, le); g.append(lb, tr); };
    let lastSec = null;
    planTree(S).forEach(G => {
      if (G.sec && G.sec !== lastSec) { lastSec = G.sec; const sh = $('div', 'sb-glb sec', G.sec.replace('|', '. ')); sh.style.gridColumn = '1 / -1'; g.append(sh); }
      const one = G.items.length === 1 && !G.g;
      if (one) return row(G.items[0], G.items[0].t || '—', '', G.items[0].t);
      row(G.agg, (G.gn ? G.gn + '. ' : '') + (G.g || 'Khác'), 'grp');
      if (gantt.full) G.items.forEach(p => row(p, '· ' + (p.t || '—'), 'sub', (G.g ? G.g + ' · ' : '') + p.t));
    });
    if (d >= a && d <= b) { const nw = $('div', 'sb-gnow'); nw.style.left = 'calc(var(--glw) + (100% - var(--glw)) * ' + (days(a, d) / T) + ')'; nw.title = 'Hôm nay'; g.append(nw); }
    c.append(wrap, $('div', 'sb-legend', 'Mỗi cột là 1 tuần (thứ 2 → chủ nhật) · ▮ Xanh = phần đã làm · Cam = đang làm · Đỏ = chậm · 🏁 viền đậm = mốc nghiệm thu · Vạch đỏ dọc = hôm nay')); W.append(c);
  }
  // V1.4.3: tiến độ dạng cây giống file Excel – Tổng › Phần (A, B, C…) › Nhóm (I, 1, 2…) › Công việc. Giữ đúng thứ tự nhập, không tự sắp xếp.
  // Mỗi việc: { sec: 'B|THI CÔNG PHẦN NGẦM', gn: '1', g: 'Tầng hầm B3', n: '', t, s, e, pct, mile }
  function aggOf(L) {
    const P = L.filter(p => p.s && p.e); if (!P.length) return { s: '', e: '', pct: 0 };
    const s = P.reduce((m, p) => p.s < m ? p.s : m, P[0].s), e = P.reduce((m, p) => p.e > m ? p.e : m, P[0].e), W = P.reduce((x, p) => x + dur(p), 0);
    return { s, e, pct: Math.round(P.reduce((x, p) => x + Math.min(100, num(p.pct)) * dur(p), 0) / W), mile: false };
  }
  const aggKh = (L, d) => { const P = L.filter(p => p.s && p.e), W = P.reduce((x, p) => x + dur(p), 0); return W ? Math.round(P.reduce((x, p) => x + planPct(p, d) * dur(p), 0) / W) : 0; };
  function planTree(S) {
    const out = []; let cur = null;
    S.plan.forEach(p => { const key = (p.sec || '') + '\u0001' + (p.gn || '') + '\u0001' + (p.g || '');
      if (!cur || cur.key !== key) { cur = { key, sec: p.sec || '', gn: p.gn || '', g: p.g || '', items: [] }; out.push(cur); }
      cur.items.push(p); });
    out.forEach(G => { G.agg = aggOf(G.items); });
    return out;
  }
  function planTable(S) {
    const d = today(), box = $('div', 'sb-tw'), t = $('table', 'sb-t sb-pt'), th = $('thead'), hr = $('tr');
    [['TT', 'n'], ['Công việc', ''], ['Bắt đầu', 'dt'], ['Số ngày', 'r dn'], ['Kết thúc', 'dt'], ['KH %', 'r pc'], ['Thực tế %', 'r pc'], ['🏁', 'c mk'], ['⚠ Chưa BG', 'c mk sb-nobgh'], ['Tình trạng', 'st'], ['Ghi chú / lý do', 'pnote'], ['', 'x']].forEach(([l, c]) => hr.append($('th', c, l)));
    th.append(hr); t.append(th); const tb = $('tbody'); t.append(tb);
    const st = p => { const [c, l] = pState(p); return $('span', 'sb-st ' + c, l); };
    const aggRow = (cls, tt, name, L, extra) => { const A = aggOf(L), tr = $('tr', cls);
      tr.append($('td', 'n', tt)); const nm = $('td', 'nm'); nm.append($('span', '', name)); if (extra) extra(nm); tr.append(nm);
      tr.append($('td', 'dt', A.s ? fdFull(A.s) : ''), $('td', 'r dn', A.s ? String(days(A.s, A.e) + 1) : ''), $('td', 'dt', A.e ? fdFull(A.e) : ''), $('td', 'r pc', aggKh(L, d) + '%'), $('td', 'r pc', A.pct + '%'), $('td', 'c mk'), $('td', 'c mk'));
      const sc = $('td', 'st'); if (A.s && cls === 'pgrp') sc.append(st({ ...A, s: A.s, e: A.e })); tr.append(sc, $('td', 'pnote'), $('td', 'x')); tb.append(tr); return tr; };   // V2.1.4: dòng Tổng + phần lớn (A, B…) không hiện tình trạng
    const insertAfter = (G) => { const last = G.items[G.items.length - 1], s0 = last && last.e ? addD(last.e, 1) : d;
      const r = { id: uid(), sec: G.sec, gn: G.gn, g: G.g, n: '', t: '', s: s0, e: addD(s0, 6), pct: 0, mile: false }; S.plan.splice(S.plan.indexOf(last) + 1, 0, r); save(); render(true);
      setTimeout(() => { const x = root.querySelector('tr[data-id="' + r.id + '"] input.sb-in'); if (x) x.focus(); }, 60); };
    const insertBelow = p => { const s0 = p.s || d, r = { id: uid(), sec: p.sec, gn: p.gn, g: p.g, n: '', t: '', s: s0, e: p.e && p.e >= s0 ? p.e : addD(s0, 6), pct: 0, mile: false };   // V2.1.3: chèn công tác mới ngay dưới dòng này (cùng nhóm)
      S.plan.splice(S.plan.indexOf(p) + 1, 0, r); save(); render(true); setTimeout(() => { const x = root.querySelector('tr[data-id="' + r.id + '"] input.sb-in'); if (x) x.focus(); }, 60); };
    if (S.plan.length) aggRow('tot', '', 'TỔNG TIẾN ĐỘ THI CÔNG', S.plan);
    let lastSec = null;
    planTree(S).forEach(G => {
      if (G.sec && G.sec !== lastSec) { lastSec = G.sec; const [sn, ...rest] = G.sec.split('|'); const name = rest.length ? rest.join('|') : sn;
        aggRow('psec', rest.length ? sn : '', name, S.plan.filter(p => (p.sec || '') === G.sec)); }
      if (G.g || G.gn) aggRow('pgrp', G.gn, G.g, G.items, RO ? null : nm => { const b = $('button', 'sb-gadd', '＋'); b.type = 'button'; b.title = 'Thêm việc vào ' + G.g; b.addEventListener('click', () => insertAfter(G)); nm.append(b); });
      G.items.forEach(p => {
        const tr = $('tr', 'pleaf ' + (num(p.pct) >= 100 ? 'done ' : '') + (pState(p)[0] === 'late' ? 'late lateBg' : pState(p)[0] === 'warn' ? 'warnBg' : '')); tr.dataset.id = p.id;
        const upd = () => render(true);
        tr.append($('td', 'n', p.n || ''));
        const nm = $('td', 'nm'); nm.append(field(p, { k: 't', lb: 'Công việc', t: 'text', ph: 'Tên công việc' })); tr.append(nm);
        const sd = $('td', 'dt'); sd.append(field(p, { k: 's', lb: 'Bắt đầu', t: 'date', on: r => { if (r.s && r.e && r.e < r.s) r.e = r.s; } }, upd));
        const dn = $('td', 'r dn'), di = $('input', 'sb-in r'); di.inputMode = 'numeric'; di.value = p.s && p.e ? String(dur(p)) : ''; di.setAttribute('aria-label', 'Số ngày'); if (RO) di.readOnly = true;
        di.addEventListener('change', () => { const n = Math.max(1, Math.round(num(di.value))); if (p.s && n) { p.e = addD(p.s, n - 1); save(); upd(); } }); dn.append(di);
        const ed = $('td', 'dt'); ed.append(field(p, { k: 'e', lb: 'Kết thúc', t: 'date' }, upd));
        const pc = $('td', 'r pc'); pc.append(field(p, { k: 'pct', lb: 'Thực tế %', t: 'num', ph: '0' }, upd));
        const mk = $('td', 'c mk'); mk.append(field(p, { k: 'mile', lb: 'Mốc nghiệm thu', t: 'chk' }));   // 🏁 giữ nguyên
        const nb = $('td', 'c mk'); nb.append(field(p, { k: 'nobg', lb: 'Chưa bàn giao mặt bằng', t: 'chk', on: r => { const w = String(r.why || '').trim(); if (r.nobg && !w) r.why = NOBG; else if (!r.nobg && w === NOBG) r.why = ''; } }));
        const sc = $('td', 'st'); sc.append(st(p));
        // V1.5.3: ghi chú / lý do chậm – dòng đang chậm mà chưa ghi thì nhắc đỏ
        const slow = pState(p)[0] === 'late', nt = $('td', 'pnote' + (slow && !String(p.why || '').trim() ? ' need' : ''));
        const ni = field(p, { k: 'why', lb: 'Ghi chú / lý do chậm', t: 'text', ph: slow ? 'Ghi lý do chậm…' : 'Ghi chú' });
        ni.addEventListener('input', () => nt.classList.toggle('need', slow && !ni.value.trim())); nt.append(ni);
        const x = $('td', 'x'); if (!RO) { const ad = $('button', 'sb-radd', '＋'); ad.type = 'button'; ad.title = 'Chèn công tác mới ngay dưới dòng này'; ad.setAttribute('aria-label', 'Chèn công tác mới dưới ' + (p.t || 'dòng này')); ad.addEventListener('click', () => insertBelow(p)); x.append(ad, delBtn(() => { S.plan.splice(S.plan.indexOf(p), 1); save(); render(true); })); }   // V2.1.3
        tr.append(sd, dn, ed, $('td', 'r pc kh', planPct(p, d) + '%'), pc, mk, nb, sc, nt, x); tb.append(tr);
      });
    });
    if (!S.plan.length) { const tr = $('tr'), td = $('td', 'sb-none', 'Chưa có hạng mục nào'); td.colSpan = 11; tr.append(td); tb.append(tr); }
    box.append(t);
    if (!RO) { const a = $('button', 'sb-add', '＋ Thêm hạng mục'); a.type = 'button'; a.addEventListener('click', () => { const T = planTree(S); if (T.length) return insertAfter(T[T.length - 1]); const r = { id: uid(), sec: '', gn: '', g: '', n: '', t: '', s: d, e: addD(d, 6), pct: 0, mile: false }; S.plan.push(r); save(); render(true); }); box.append(a); }
    return box;
  }


  // ---------- ✅ CÔNG VIỆC ----------
  function task(W, S) {
    const d = today(), wk = addD(d, 7);
    const th = sec(W, '✅ Công việc & giao việc'); th.classList.add('sb-sechf');   // V1.5.17: bỏ dòng chữ phụ, đưa bộ lọc lên cùng dòng tiêu đề
    const F = [['open', 'Chưa xong', S.tasks.filter(t => t.st !== 'done').length], ['today', 'Hôm nay', S.tasks.filter(t => t.st !== 'done' && t.due === d).length], ['late', 'Quá hạn', S.tasks.filter(taskLate).length],
      ['week', '7 ngày tới', S.tasks.filter(t => t.st !== 'done' && t.due && t.due >= d && t.due <= wk).length], ['done', 'Đã xong', S.tasks.filter(t => t.st === 'done').length], ['all', 'Tất cả', S.tasks.length]];
    th.append(chips(F, flt.task, v => { flt.task = v; flt.cat = 'all'; render(true); }));   // đổi bộ lọc → xem lại tất cả bộ phận cho khỏi trống
    // V1.5.1: số việc ở từng bộ phận đếm theo bộ lọc đang chọn (Đã xong → đếm việc đã xong), không còn luôn = 0
    const pick0 = { open: t => t.st !== 'done', today: t => t.st !== 'done' && t.due === d, late: taskLate, week: t => t.st !== 'done' && t.due && t.due >= d && t.due <= wk, done: t => t.st === 'done', all: () => true }[flt.task] || (() => true);
    const open = S.tasks.filter(pick0), cc = c => open.filter(t => catOf(t) === c);
    const CF = [['all', 'Tất cả bộ phận', open.length], ...catList().map(([v, l]) => [v, l, cc(v).length])];
    const cw = chips(CF, flt.cat || 'all', v => { flt.cat = v; render(true); }); cw.classList.add('sb-catchips');
    cw.querySelectorAll('.sb-chip').forEach((b, i) => { if (i) { const v = catList()[i - 1][0]; b.style.setProperty('--c', catColor(v)); const lt = cc(v).filter(taskLate).length; if (lt) b.append($('i', 'sb-chipbad', lt + ' trễ')); } });
    if (!RO) { const ed = $('button', 'sb-chip sb-chipadd', '＋ Bộ phận'); ed.type = 'button'; ed.title = 'Thêm bộ phận mới'; ed.addEventListener('click', () => addCat(id => { flt.cat = id; render(true); })); const st = $('button', 'sb-chip', '⚙️'); st.type = 'button'; st.title = 'Đổi tên / xoá bộ phận'; st.setAttribute('aria-label', 'Sửa danh sách bộ phận'); st.addEventListener('click', catDlg); cw.append(ed, st); }
    W.append(cw);
    W.append(quickAdd(S, 'Gõ việc cần làm rồi Enter… (vd: Kiểm tra cốt thép dầm tầng 2)', flt.task === 'today' ? d : ''));
    const pick = { open: t => t.st !== 'done', today: t => t.st !== 'done' && t.due === d, late: taskLate, week: t => t.st !== 'done' && t.due && t.due >= d && t.due <= wk, done: t => t.st === 'done', all: () => true }[flt.task] || (() => true);
    const ord = { cao: 0, tb: 1, thap: 2 };
    const R0 = S.tasks.filter(pick).filter(t => !flt.cat || flt.cat === 'all' || catOf(t) === flt.cat).sort((a, b) => (a.st === 'done') - (b.st === 'done') || (ord[a.pri] ?? 1) - (ord[b.pri] ?? 1) || (a.due || '9').localeCompare(b.due || '9'));
    const groups = (!flt.cat || flt.cat === 'all') ? catList().map(([v, l]) => [v, l, R0.filter(t => catOf(t) === v)]).filter(g => g[2].length) : [[flt.cat, catName(flt.cat), R0]];
    if (!groups.length) groups.push([catDef(), '', []]);
    for (const [gv, gl, R] of groups) {
    if (gl && groups.length > 1) { const gh = $('div', 'sb-grph'); gh.append(catTag(gv), $('span', '', R.length + ' việc' + (R.filter(taskLate).length ? ' · ' + R.filter(taskLate).length + ' quá hạn' : '') + (R.filter(t => t.pri === 'cao' && t.st !== 'done').length ? ' · ' + R.filter(t => t.pri === 'cao' && t.st !== 'done').length + ' ưu tiên cao' : ''))); W.append(gh); }
    W.append(table(R, [
      { k: 'ok', lb: '✓', t: 'calc', w: '34px', f: t => { const c = $('input', 'sb-chk'); c.type = 'checkbox'; c.checked = t.st === 'done'; c.disabled = RO; c.setAttribute('aria-label', 'Xong'); c.addEventListener('change', () => { t.st = c.checked ? 'done' : 'todo'; if (c.checked) t.doneAt = d; todoPush(t, true); save(); render(true); }); return c; } },
      { k: 't', lb: 'Công việc', t: 'text', rr: false }, { k: 'cat', lb: 'Bộ phận', t: 'sel', o: () => [...catList(), [NEWCAT, '＋ Thêm bộ phận…']], w: '118px', on: t => { if (t.cat !== NEWCAT) return; t.cat = catDef(); addCat(id => { t.cat = id; save(); render(true); }); } }, { k: 'who', lb: 'Người phụ trách', who: true, t: 'text', w: '14%', rr: false },
      { k: 'due', lb: 'Hạn', t: 'date', w: '128px', on: t => todoPush(t, true) }, { k: 'pri', lb: 'Ưu tiên', t: 'sel', o: PRI, w: '96px' },
      { k: 'lt', lb: 'Trễ', t: 'calc', w: '70px', f: t => taskLate(t) ? $('b', 'sb-due late', 'Trễ ' + days(t.due, d) + ' ngày') : t.st !== 'done' && t.due === d ? $('b', 'sb-due today', 'Hôm nay') : t.st !== 'done' && t.due === addD(d, 1) ? $('b', 'sb-due tmr', 'Mai') : '' },   // V1.5.12
      { k: 'st', lb: 'Trạng thái', t: 'sel', o: TST, w: '106px', on: t => todoPush(t, true) }
    ], { list: S.tasks, num: false, empty: flt.task === 'open' && (!flt.cat || flt.cat === 'all') ? 'Chưa có việc nào – gõ ở ô trên rồi Enter' : 'Không có việc nào ở bộ lọc này' + (flt.cat && flt.cat !== 'all' ? ' – bấm "Tất cả bộ phận" để xem hết' : ''), cls: t => (t.st === 'done' ? 'done' : '') + (taskLate(t) ? ' late lateBg dueLate' : t.st !== 'done' && t.due === d ? ' dueToday' : '') + (t.pri === 'cao' && t.st !== 'done' ? ' hot' : ''), extra: (t, x) => { if (!WEB) x.append(bellBtn(t, () => t.t, S)); } }));
    }
  }

  // ---------- 📓 NHẬT KÝ ----------
  let openLogId = null;
  function openLog(S, dd) { rp = { kind: 'd', off: 0 }; rpDay = dd; rpEdit = false; tab = 'rep'; render(true); }   // V1.5.11: nhật ký → Báo cáo ngày
  // V1.5.11: E. Kế hoạch – tự tổng hợp việc ngày mai: hạng mục tiến độ đang / sẽ thi công, công việc tới hạn / quá hạn, vấn đề cần giải quyết
  // ---------- 🗓️ KẾ HOẠCH (V1.5.13) – xem tổng hợp theo NGÀY hoặc TUẦN: Thi công · Công việc · Cần giải quyết · Vật tư cần về ----------
  let khDay = '', khMode = 'd', khWk = 0;
  const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const dowLb = x => DOW[new Date(x + 'T00:00').getDay()] + ' ' + fd(x);
  function khData(S, a, b) {
    return {
      P: S.plan.filter(p => p.s && p.e && p.s <= b && p.e >= a && num(p.pct) < 100),
      T: S.tasks.filter(t => t.st !== 'done' && t.due && t.due <= b).sort((x, y) => x.due.localeCompare(y.due)),
      I: S.issues.filter(x => x.st !== 'dong' && x.due && x.due <= b).sort((x, y) => x.due.localeCompare(y.due)),
      M: S.mats.filter(m => m.st !== 've' && m.need && m.need <= b).sort((x, y) => x.need.localeCompare(y.need)) };
  }
  function khZalo(S, a, b, K) {
    const nm = String(S.name || '').trim(), L = ['🗓️ Kế hoạch ' + (a === b ? 'ngày ' + fdFull(a) : 'tuần ' + fd(a) + ' – ' + fdFull(b)) + ' - ' + (/^dự án/i.test(nm) ? nm : 'Dự án ' + nm)];
    L.push('1. Thi công:', ...(K.P.length ? K.P.map(p => '- ' + plab(p) + (p.s >= a ? ' (bắt đầu ' + fd(p.s) + ')' : '')) : ['- Không']));
    L.push('2. Công việc:', ...(K.T.length ? K.T.map(t => '- ' + (t.t || '') + (t.who ? ' (' + t.who + ')' : '') + ' – hạn ' + dowLb(t.due) + (t.due < today() ? ' ⚠ trễ' : '')) : ['- Không']));
    L.push('3. Cần giải quyết:', ...(K.I.length ? K.I.map(x => '- ' + String(x.t || '').split('\n')[0] + (x.who ? ' (' + x.who + ')' : '') + ' – hạn ' + fd(x.due)) : ['- Không']));
    L.push('4. Vật tư cần về:', ...(K.M.length ? K.M.map(m => '- ' + (m.name || '') + (m.qty ? ' ' + m.qty + ' ' + (m.unit || '') : '') + ' – cần ' + dowLb(m.need) + (m.sup ? ' (' + m.sup + ')' : '') + (m.by ? ' · đề xuất: ' + m.by : '')) : ['- Không']));
    return L.join('\n');
  }
  function khAdd(k, S, due) {   // 👥 V1.6.0: thêm nhanh từ Kế hoạch (người được chia sẻ)
    const d = today(), dd = due && due >= d ? due : d;
    const T = { task: ['✅ Thêm công việc', { id: uid(), t: '', who: data.lastWho || '', due: dd, pri: 'tb', cat: catDef(), st: 'todo', at: d }, [['t', 'Công việc', 'text', 'vd: Gửi hồ sơ nghiệm thu cốt thép'], ['who', 'Người phụ trách', 'who'], ['due', 'Hạn', 'date'], ['cat', 'Bộ phận', 'cat']], 't', 'tasks'],
      issue: ['⚠️ Thêm vấn đề cần giải quyết', { id: uid(), d, type: 'ht', t: '', prop: '', who: '', due: dd, st: 'mo', res: '' }, [['t', 'Vấn đề', 'area'], ['prop', 'Đề xuất xử lý', 'area'], ['who', 'Người chịu TN', 'who'], ['due', 'Hạn', 'date']], 't', 'issues'],
      mat: ['🧱 Thêm vật tư cần về', { id: uid(), name: '', by: data.lastBy || data.lastWho || '', unit: '', qty: '', need: dd, for: '', sup: '', st: 'de' }, [['name', 'Vật tư', 'text', 'Thép D16'], ['by', 'Người đề xuất', 'who'], ['qty', 'Số lượng', 'num'], ['unit', 'ĐVT', 'text'], ['need', 'Cần ngày', 'date'], ['for', 'Cho hạng mục', 'text'], ['sup', 'Nhà cung cấp', 'text']], 'name', 'mats'] }[k];
    const [ttl, r, F, req, list] = T;
    dialog(ttl, b => { const g = $('div', 'sb-fg');
      F.forEach(([kk, lb, t, ph]) => { const c = t === 'who' ? { k: kk, lb, t: 'text', who: true, rr: false, ns: true } : t === 'cat' ? { k: kk, lb, t: 'sel', o: catList(), rr: false, ns: true } : { k: kk, lb, t, ph, rr: false, ns: true }; g.append(lab(lb, field(r, c), t === 'area' || kk === 't' || kk === 'name')); });
      b.append(g); }, b => {
      b.querySelectorAll('input,textarea,select').forEach(i => i.dispatchEvent(new Event('change')));
      if (!String(r[req] || '').trim()) { toast('Nhập ' + F[0][1].toLowerCase() + ' trước'); return false; }
      if (r.who) rememberWho(r.who); if (r.by) { rememberWho(r.by); data.lastBy = r.by.trim(); }
      S[list].push(r); save(); render(true); toast('＋ Đã thêm'); }, 'Thêm');
  }
  // ✍️ V2.0.3 (anh Nhật 14/11): SỬA TAY TOÀN BỘ văn bản (Báo cáo tuần/tháng, Kế hoạch tuần) – bấm chữ nào sửa chữ đó, 💾 Lưu nguyên bản đã sửa theo kỳ (S.reports[key].html)
  let hdEdit = '', hdFresh = false, rpMode = 'auto', hdFlush = null;   // V2.2.6: báo cáo tuần/tháng 2 kiểu tách riêng – 'auto' (tự động) · 'tay' (bản chỉnh tay sao từ bản tự động, lưu riêng)
  const hdStore = S => { if (!S.reports || typeof S.reports !== 'object' || Array.isArray(S.reports)) S.reports = {}; return S.reports; };
  // V2.2.6b: khi SỬA TAY – mỗi hàng bảng / dòng danh sách có ✕ xoá hàng; mục 3–6 (báo cáo) và các mục danh sách có ô "＋ Gõ rồi Enter" kiểu todo list
  // V2.2.11: bỏ 1 cột theo tiêu đề trong các bảng của bản đã lưu (vd cột "Đạt % KH" đã bỏ ở bản tự động – bản chỉnh tay cũ bỏ theo cho đồng bộ)
  function dropCol(d, re) { d.querySelectorAll('table').forEach(t => { const hr = t.querySelector('thead tr') || t.rows[0]; if (!hr) return; const i = [...hr.cells].findIndex(c => re.test(c.textContent.trim())); if (i < 0) return;
    [...t.rows].forEach(r => { let k = 0; for (const c of [...r.cells]) { const sp = c.colSpan || 1; if (i >= k && i < k + sp) { if (sp > 1) c.colSpan = sp - 1; else c.remove(); break; } k += sp; } }); }); }
  function hdDrop6(d) {   // V2.2.16: bản chỉnh tay cũ – mục 6 Đề xuất CHT gộp vào mục 4 Vướng mắc và đề xuất rồi bỏ
    const secs = [...d.querySelectorAll('section')], s6 = secs.find(x => /^6\.\s*Đề xuất/i.test(((x.querySelector('h2') || {}).textContent || '').trim())), s4 = secs.find(x => /^4\.\s*Vướng mắc/i.test(((x.querySelector('h2') || {}).textContent || '').trim()));
    if (!s6) return; const items = [...s6.querySelectorAll('li')].filter(li => !li.classList.contains('sb-none') && li.textContent.trim());
    if (items.length && s4) { let u = s4.querySelector(':scope > ol.sb-hol') || s4.querySelector(':scope > ul.sb-rpaddv') || s4.querySelector(':scope > ul.sb-list'); if (!u) { u = $('ul', 'sb-rpaddv'); s4.append(u); } u.querySelectorAll(':scope > li.sb-none').forEach(x => x.remove()); items.forEach(li => u.append($('li', '', li.textContent.trim()))); }
    s6.remove(); }
  function hdSub3(d) {   // V2.2.18: bản chỉnh tay cũ – mục 3 chưa chia thì chia 3.1 Hiện trường / 3.2 Hồ sơ cho giống bản tự động (dòng cũ đưa vào 3.1, anh tự chuyển)
    const s3 = [...d.querySelectorAll('section')].find(x => /^3\./.test(((x.querySelector('h2') || {}).textContent || '').trim())); if (!s3) return;
    const mk = (sk, lb) => { const sb = $('div', 'sb-rpsub'); sb.dataset.sub = sk; sb.append($('h3', 'sb-rph3', lb)); return sb; };
    if (s3.querySelector(':scope > .sb-rpsub')) { if (![...s3.querySelectorAll(':scope > .sb-rpsub h3')].some(h => /^3\.3/.test(h.textContent.trim()))) { const n = mk('nt', '3.3 Nghiệm thu'); n.append($('ul', 'sb-list')); s3.append(n); } return; }   // V2.2.27
    const a = mk('ht', '3.1 Hiện trường'), b = mk('hs', '3.2 Hồ sơ'), h = s3.querySelector('h2');
    [...s3.children].filter(x => x !== h).forEach(x => a.append(x));
    if (!a.querySelector('li')) a.append($('ul', 'sb-list'));
    b.append($('ul', 'sb-list')); const n3 = mk('nt', '3.3 Nghiệm thu'); n3.append($('ul', 'sb-list')); s3.append(a, b, n3); }
  const rpLogo = () => { const im = document.createElement('img'); im.className = 'sb-rplogo'; im.src = WEB ? 'https://raw.githubusercontent.com/nhatphan79/nhatphan79/claude/loving-ramanujan-om0dq8/haohao-shop-web/ct/acon-logo.png' : 'acon-logo.png'; im.alt = 'ACON Construction'; return im; };   // V2.2.29: logo ACON đầu báo cáo / kế hoạch
  const RP_LAP = 'Phan Thanh Nhật';
  // V2.2.31: in nhiều trang – lề trên / dưới cho MỌI trang (trang 2, 3… không dính mép) mà không hiện chữ của trình duyệt: lúc in bọc bản báo cáo trong bảng có thead / tfoot trống (lặp lại mỗi trang)
  window.addEventListener('beforeprint', () => { if (!document.body.classList.contains('sb-printing')) return; const a = root && root.querySelector('article.sb-rp'); if (!a || a.querySelector(':scope > table.sb-prw')) return;
    const t = document.createElement('table'), th = document.createElement('thead'), tb = document.createElement('tbody'), tf = document.createElement('tfoot'), mk = c => { const tr = document.createElement('tr'), td = document.createElement('td'); if (c) td.append(c); tr.append(td); return [tr, td]; };
    t.className = 'sb-prw'; const [h1] = mk($('div', 'sb-prsp')), [b1, bd] = mk(), [f1] = mk($('div', 'sb-prsp b'));
    bd.append(...a.childNodes); th.append(h1); tb.append(b1); tf.append(f1); t.append(th, tb, tf); a.append(t); a.classList.add('sb-prwon'); });
  window.addEventListener('afterprint', () => { document.querySelectorAll('article.sb-rp > table.sb-prw').forEach(t => { const a = t.parentElement, bd = t.querySelector(':scope > tbody > tr > td'); a.append(...(bd ? bd.childNodes : [])); t.remove(); a.classList.remove('sb-prwon'); }); });   // V2.2.19: chân báo cáo chỉ còn Người lập (anh Nhật)
  const rpFoot = () => { const ft = $('footer', 'sb-rpf sb-rpf1'), bx = $('div', 'sb-rpsig'); bx.append($('b', '', 'Người lập'), $('span', 'sb-rpsn', RP_LAP)); ft.append(bx); return ft; };
  function hdDecor(d) {   // V2.2.8: mỗi mục danh sách gộp thành 1 danh sách ĐÁNH SỐ 1, 2, 3… sửa / xoá từng dòng; bảng xoá hàng thì STT tự đánh lại
    const TBL = t => /^[0-9]+\.\s*(Nhân lực|Khối lượng)/i.test(t);
    const clean = t => String(t || '').replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\u2713\u2714\s]+/u, '').replace(/\s+/g, ' ').trim();
    const conts = () => [...d.querySelectorAll('section')].flatMap(sec => { const sb = sec.querySelectorAll(':scope > .sb-rpsub'); return sb.length ? [...sb] : [sec]; });   // V2.2.15: mục 3 chia Hiện trường / Hồ sơ – mỗi phần 1 danh sách riêng
    conts().forEach(sec => { const h = sec.querySelector(':scope > h2, :scope > h3'); if (!h || TBL(h.textContent.trim())) return;
      const srcs = [...sec.querySelectorAll(':scope > ul.sb-list, :scope > ul.sb-rpaddv, :scope > ul.sb-rpadd, :scope > p.sb-p, :scope > p.sb-rpsum')];
      let ol = sec.querySelector(':scope > ol.sb-hol'); if (!ol) { ol = $('ol', 'sb-hol'); (srcs[0] ? sec.insertBefore(ol, srcs[0]) : h.after(ol)); }
      srcs.forEach(x => { if (x.tagName === 'P') { const t = clean(x.textContent); if (t) ol.append($('li', '', t)); }
        else x.querySelectorAll(':scope > li:not(.sb-none)').forEach(li => { const a = li.querySelector('span'), b = li.querySelector('small, em'); const t = clean(a ? a.textContent + (b && b.textContent.trim() ? ' – ' + b.textContent.trim() : '') : li.textContent); if (t) ol.append($('li', '', t)); });
        x.remove(); });
      sec.querySelectorAll(':scope > .sb-none, :scope > ul > li.sb-none').forEach(x => x.remove()); });
    const renum = tb => { if (!tb || tb.tagName !== 'TBODY') return; let n = 0; [...tb.rows].forEach(r => { if (r.classList.contains('sum') || r.classList.contains('sb-hrow')) return; const c = r.cells[0]; if (c && /^\d*$/.test(c.textContent.replace('✕', '').trim())) c.textContent = String(++n); }); };
    const xBtn = row => { if (row.querySelector(':scope > .sb-rowx, :scope > td:last-child > .sb-rowx')) return;
      const hb = $('button', 'sb-rowx sb-rowh sb-noprint', row.classList.contains('sb-hrow') ? '🙈' : '👁'); hb.type = 'button'; hb.contentEditable = 'false'; hb.title = 'Ẩn / hiện hàng này (ẩn thì không in, không chép Zalo, vẫn giữ để bật lại)'; hb.setAttribute('aria-label', 'Ẩn hoặc hiện hàng này');   // V2.2.13: chế độ ẩn
      hb.addEventListener('mousedown', e => e.preventDefault()); hb.addEventListener('click', e => { e.preventDefault(); const h = row.classList.toggle('sb-hrow'); hb.textContent = h ? '🙈' : '👁'; renum(row.parentElement); });
      const x = $('button', 'sb-rowx sb-noprint', '✕'); x.type = 'button'; x.contentEditable = 'false'; x.title = 'Xoá hàng này'; x.setAttribute('aria-label', 'Xoá hàng này');
      x.addEventListener('mousedown', e => e.preventDefault()); x.addEventListener('click', e => { e.preventDefault(); const tb = row.parentElement; row.remove(); renum(tb); }); (row.tagName === 'TR' ? row.lastElementChild || row : row).append(x, hb); };
    d.querySelectorAll('tbody tr, ul li, ol li').forEach(xBtn);
    conts().forEach(sec => { const h = sec.querySelector(':scope > h2, :scope > h3'); if (!h) return; const t = h.textContent.trim(); if (TBL(t)) return;
      const w = $('div', 'sb-hadd sb-noprint'); w.contentEditable = 'false'; const ni = $('input', 'sb-in'); ni.placeholder = '＋ Gõ thêm dòng cho "' + t.replace(/\s*\(.*$/, '').replace(/^[0-9]+\.\s*/, '') + '" rồi Enter…'; ni.setAttribute('aria-label', 'Thêm dòng ' + t);
      ni.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); const v = ni.value.trim(); if (!v) return; ni.value = '';
        let u = sec.querySelector(':scope > ol.sb-hol'); if (!u) { u = $('ol', 'sb-hol'); sec.insertBefore(u, w); }
        const li = $('li', '', v); u.append(li); xBtn(li); });
      w.append(ni); sec.append(w); });
  }

  function hdTools(S, key, label, act, mode) {   // mode: undefined = kiểu cũ (kế hoạch tuần) · 'auto' · 'tay' (V2.2.6)
    const N = hdStore(S)[key] = hdStore(S)[key] || {};
    if (mode === 'auto') { if (hdEdit === key) hdEdit = ''; return { on: false, N, note: () => {}, put: (W, d) => W.append(d) }; }   // V2.2.6: bản tự động – luôn số liệu mới, không dính bản chỉnh tay
    const on = hdEdit === key, TAY = mode === 'tay'; let doc = null;
    if (!RO) {
      if (!on) {
        if (TAY && !N.html) { const mk = $('button', 'sb-btn sm', '✏️ Tạo bản chỉnh tay'); mk.type = 'button'; mk.title = 'Sao 1 bản từ báo cáo tự động hiện tại rồi sửa tuỳ ý – lưu riêng, không ảnh hưởng bản tự động'; mk.addEventListener('click', () => { hdFresh = true; hdEdit = key; render(true); }); act.append(mk); }
        else { const ed = $('button', 'sb-btn ghost sm', N.html ? '✏️ Sửa tiếp' : '✏️ Chỉnh tay'); ed.type = 'button'; ed.title = 'Sửa trực tiếp mọi chữ, số trong ' + label; ed.addEventListener('click', () => { hdFresh = false; hdEdit = key; render(true); }); act.append(ed); }
        if (N.html) { const bk = $('button', 'sb-btn ghost sm', TAY ? '↺ Tạo lại từ bản tự động' : '↺ Về bản tự động'); bk.type = 'button';
          bk.title = TAY ? 'Sao lại bản tự động mới nhất để sửa (bản chỉnh tay cũ bị thay khi bấm 💾 Lưu)' : 'Bỏ bản đã sửa tay – lấy lại số liệu tự động mới nhất';
          bk.addEventListener('click', () => { if (TAY) { hdFresh = true; hdEdit = key; render(true); return; } if (!confirm('Bỏ bản đã sửa tay của ' + label + ' và quay về bản tự động?')) return; delete N.html; delete N.savedAt; save(); render(true); toast('↺ Đã về bản tự động'); }); act.append(bk); }
        if (TAY && N.html) { const dx = $('button', 'sb-btn ghost sm', '🗑 Xoá bản chỉnh tay'); dx.type = 'button'; dx.addEventListener('click', () => { if (!confirm('Xoá bản chỉnh tay của ' + label + '? (bản tự động không đổi)')) return; delete N.html; delete N.savedAt; save(); render(true); toast('🗑 Đã xoá bản chỉnh tay'); }); act.append(dx); } }
      else { const sv = $('button', 'sb-btn sm', '💾 Lưu'), no = $('button', 'sb-btn ghost sm', 'Huỷ'); sv.type = no.type = 'button';
        sv.addEventListener('click', () => { if (!doc) return; hdSnap(); hdEdit = ''; hdFresh = false; render(true); toast('💾 Đã lưu ' + (TAY ? 'bản chỉnh tay ' : '') + label); });
        no.textContent = '✓ Xong'; no.title = 'Thoát chế độ sửa (mọi thay đổi đã tự lưu)';
        no.addEventListener('click', () => { hdSnap(); hdEdit = ''; hdFresh = false; render(true); }); act.append(sv, no); }
    }
    // V2.2.32: chỉnh tay TỰ LƯU liên tục (gõ, xoá / thêm dòng → 1 giây sau tự lưu; rời trang / đổi tab cũng lưu) – không còn mất bản đang sửa
    function hdSnap() { if (!doc || !on) return false; const c = doc.cloneNode(true); c.querySelectorAll('input,textarea').forEach(x => x.replaceWith(document.createTextNode(x.value || ''))); c.querySelectorAll('.sb-noprint,button,.sb-rpx').forEach(x => x.remove()); c.querySelectorAll('[contenteditable],[tabindex],[title]').forEach(x => { x.removeAttribute('contenteditable'); x.removeAttribute('tabindex'); }); const box = $('div'); box.append(...cleanHtml(c.innerHTML)); if (box.innerHTML === N.html) return false; N.html = box.innerHTML; N.savedAt = Date.now(); if (hdEdit === key) hdFresh = false; save(); return true; }
    const hdAuto = d => { if (!on || RO) return; let t = 0; const go = () => { clearTimeout(t); t = 0; if (hdSnap()) { const n = document.querySelector('.sb-editnote'); if (n) n.dataset.saved = '✅ Đã tự lưu ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } };
      const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(go, 1000); }); mo.observe(d, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
      d.addEventListener('input', () => { clearTimeout(t); t = setTimeout(go, 1000); });
      const fl = () => { if (t) go(); }; window.addEventListener('pagehide', fl); document.addEventListener('visibilitychange', () => { if (document.hidden) fl(); }); hdFlush = fl; };
    const useHtml = N.html && !(on && hdFresh);
    return { on, N, note: W => { if (on) W.append($('div', 'sb-note sb-noprint sb-editnote', '✏️ Đang sửa tay' + (hdFresh ? ' (bản sao từ báo cáo tự động)' : '') + ': bấm vào chữ, số bất kỳ để sửa · Enter = xuống dòng · xoá / thêm dòng thoải mái · 💾 tự lưu liên tục (1 giây sau mỗi lần sửa).'));
        else if (TAY && !N.html) W.append($('div', 'sb-note sb-noprint', '✏️ Chưa có bản chỉnh tay cho kỳ này – bên dưới là bản tự động. Bấm “✏️ Tạo bản chỉnh tay” để sao 1 bản rồi sửa; bản chỉnh tay lưu riêng, không ảnh hưởng bản tự động.'));
        else if (N.html && N.savedAt) W.append($('div', 'sb-note sb-noprint', TAY ? '✏️ Bản chỉnh tay – lưu lúc ' + new Date(N.savedAt).toLocaleString('vi-VN') + '. Tách riêng với bản tự động (xem bản tự động: bấm 🤖 Tự động).' : '✏️ Bản đã sửa tay – lưu lúc ' + new Date(N.savedAt).toLocaleString('vi-VN') + '. Số liệu kỳ này giữ nguyên như bản đã sửa (bấm ↺ Về bản tự động để lấy số liệu mới).')); },
      put: (W, d) => { doc = d; setTimeout(() => hdAuto(d), 0); if (useHtml) { d.replaceChildren(...cleanHtml(N.html)); dropCol(d, /^Đạt\s*%\s*KH$/i); d.querySelectorAll('h2').forEach(h => { if (/^3\.\s*Kết quả chính/i.test(h.textContent.trim())) h.textContent = '3. Công việc thi công trong ' + (/^M/.test(key) ? 'tháng' : 'tuần'); if (/^4\.\s*Vướng mắc\s*$/i.test(h.textContent.trim())) h.textContent = '4. Vướng mắc và đề xuất'; }); hdDrop6(d); hdSub3(d); d.querySelectorAll('footer.sb-rpf').forEach(f => f.replaceWith(rpFoot())); { const h0 = d.querySelector('.sb-rph'); if (h0 && !h0.querySelector('.sb-rplogo')) h0.prepend(rpLogo()); } if (/^K?W\d{4}-/.test(key)) { const a = key.replace(/^K?W/, ''), lb = wkLabel(S, a, addD(a, 6)), k0 = d.querySelector('.sb-rpk'); if (k0 && /^(BÁO CÁO|KẾ HOẠCH) TUẦN/i.test(k0.textContent.trim())) k0.textContent = (/^KẾ/i.test(k0.textContent.trim()) ? 'KẾ HOẠCH ' : 'BÁO CÁO ') + lb.toUpperCase(); const m0 = d.querySelector('.sb-rpm'); if (m0) m0.textContent = m0.textContent.replace(/\s*·?\s*Tuần \d*\s*\(?\d{2}\/\d{2} – \d{2}\/\d{2}\/\d{4}\)?( \([^)]*\))?/, '').replace(/^\s*·\s*/, ''); } d.querySelectorAll('section.sb-rpwarn').forEach(x => x.classList.remove('sb-rpwarn')); d.querySelectorAll('section').forEach(x => { if (/^5\.\s*Kế hoạch/i.test(((x.querySelector('h2') || {}).textContent || '').trim())) x.classList.add('sb-rpnext'); }); } if (on) { d.contentEditable = 'true'; d.spellcheck = false; d.classList.add('editing', 'sb-hedit'); hdDecor(d); } W.append(d); } };
  }

  const hdSaved = (S, pre, act, go) => { const L = Object.entries(S.reports || {}).filter(([k, v]) => k.startsWith(pre) && /^\d/.test(k.slice(pre.length)) && v && (v.html || (v.add && Object.values(v.add).some(z => Array.isArray(z) && z.some(t => String(t).trim()))) || (v.hide && Object.values(v.hide).some(z => Array.isArray(z) && z.length)))).sort((x, y) => x[0] < y[0] ? 1 : -1); if (!L.length) return;
    const sel = $('select', 'sb-in sb-rpsaved'); sel.setAttribute('aria-label', 'Bản đã lưu'); const o0 = $('option', '', '📚 Đã lưu (' + L.length + ')'); o0.value = ''; sel.append(o0);
    L.forEach(([k, v]) => { const a = k.slice(pre.length); const o = $('option', '', (a.length === 7 ? 'Tháng ' + (+a.slice(5, 7)) + '/' + a.slice(0, 4) : wkLabel(S, a, addD(a, 6))) + (v.html ? ' ✏️' : '')); o.value = a; sel.append(o); });
    sel.addEventListener('change', () => { if (sel.value) go(sel.value); }); act.append(sel); };
  function kehoach(W, S) {
    const d = today(); if (!khDay) khDay = addD(d, 1);
    const mon = x => addD(x, -((new Date(x + 'T00:00').getDay() + 6) % 7));
    const a = khMode === 'w' ? addD(mon(d), khWk * 7) : khDay, b = khMode === 'w' ? addD(a, 6) : khDay;
    const ttl = khMode === 'w' ? 'tuần ' + fd(a) + ' – ' + fdFull(b) + (khWk === 0 ? ' (tuần này)' : khWk === 1 ? ' (tuần sau)' : '') : 'ngày ' + fdFull(khDay) + (khDay === d ? ' (hôm nay)' : khDay === addD(d, 1) ? ' (ngày mai)' : '');
    const h = sec(W, '🗓️ Kế hoạch ' + ttl, GL() ? 'Bấm ＋ Thêm để ghi việc, vấn đề, vật tư · ✓ Xong khi đã làm xong' : 'Tự tổng hợp từ 📅 Tiến độ, ✅ Công việc, ⚠️ Vấn đề, 🧱 Vật tư – bấm dòng để sửa ở mục đó');
    const bar = $('div', 'sb-rpbar sb-noprint');
    bar.append(chips([['d', 'Ngày'], ['w', 'Tuần']], khMode, v => { khMode = v; render(true); }));
    const nav = $('div', 'sb-row'), pv = $('button', 'sb-btn ghost sm', '‹'), nx = $('button', 'sb-btn ghost sm', '›'); pv.type = nx.type = 'button';
    pv.setAttribute('aria-label', khMode === 'w' ? 'Tuần trước' : 'Ngày trước'); nx.setAttribute('aria-label', khMode === 'w' ? 'Tuần sau' : 'Ngày sau');
    pv.addEventListener('click', () => { if (khMode === 'w') khWk--; else khDay = addD(khDay, -1); render(true); }); nx.addEventListener('click', () => { if (khMode === 'w') khWk++; else khDay = addD(khDay, 1); render(true); });
    if (khMode === 'w') { nav.append(pv, $('b', 'sb-rplabel', fd(a) + ' – ' + fd(b)), nx); if (khWk) { const c = $('button', 'sb-btn ghost sm', 'Tuần này'); c.type = 'button'; c.addEventListener('click', () => { khWk = 0; render(true); }); nav.append(c); } }
    else { const di = $('input', 'sb-in'); di.type = 'date'; di.value = khDay; di.setAttribute('aria-label', 'Chọn ngày'); di.addEventListener('change', () => { if (di.value) { khDay = di.value; render(true); } }); nav.append(pv, di, nx);
      if (khDay !== addD(d, 1)) { const c = $('button', 'sb-btn ghost sm', 'Ngày mai'); c.type = 'button'; c.addEventListener('click', () => { khDay = addD(d, 1); render(true); }); nav.append(c); } }
    const K = khData(S, a, b), cp = $('button', 'sb-btn sm', '📋 Chép gửi Zalo'); cp.type = 'button';
    const WK = khMode === 'w', act = $('div', 'sb-row'), HD = WK ? hdTools(S, 'KW' + a, 'kế hoạch tuần ' + fd(a) + ' – ' + fd(b), act) : null;   // ✍️ V2.0.3: kế hoạch tuần = văn bản như báo cáo tuần
    cp.addEventListener('click', async () => { const lv = root.querySelector('article.sb-khdoc'); const t = HD && HD.N.html && lv ? lv.innerText : khZalo(S, a, b, K); try { await navigator.clipboard.writeText(t); toast('📋 Đã chép kế hoạch – dán vào Zalo'); } catch { dialog('📋 Kế hoạch', bb => { const ta = $('textarea', 'sb-in sb-ta'); ta.rows = 16; ta.value = t; bb.append(ta); }, () => {}, 'Đóng'); } });
    act.prepend(cp);
    if (WK) { const pr = $('button', 'sb-btn ghost sm', '🖨 In / Lưu PDF'); pr.type = 'button'; pr.addEventListener('click', () => { document.body.classList.add('sb-printing'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('sb-printing'), 500); }, 50); }); act.insertBefore(pr, cp.nextSibling);
      if (!RO) hdSaved(S, 'KW', act, x => { khWk = Math.round((Date.parse(x) - Date.parse(mon(d))) / (7 * 864e5)); hdEdit = ''; render(true); }); }
    bar.append(nav, act); W.append(bar);
    let host = W, doc = null;
    if (WK) { HD.note(W); doc = $('article', 'sb-rp sb-khdoc'); host = doc; const hd = $('header', 'sb-rph');
      hd.append(rpLogo(), $('div', 'sb-rpk', 'KẾ HOẠCH ' + wkLabel(S, a, b).toUpperCase()), $('h1', '', S.name), $('div', 'sb-rpm', [S.code, S.owner ? 'CĐT: ' + S.owner : '', S.addr].filter(Boolean).join(' · '))); doc.append(hd); }
    const ged = GL() && !RO ? { task: [t => { t.st = 'done'; }, () => khAdd('task', S, b)], issue: [x => { x.st = 'dong'; }, () => khAdd('issue', S, b)], mat: [m => { m.st = 've'; }, () => khAdd('mat', S, b)] } : {};   // 👥 V1.6.0: người được chia sẻ – ✓ xong / ＋ thêm ngay tại Kế hoạch
    const grid = (title, heads, rows, go, empty) => {
      const E = ged[go[0]];
      const c = $('section', 'sb-khs'), hh = $('h3', 'sb-khh'); hh.append($('span', '', title), $('small', '', rows.length + ' mục'));
      if (E) { const ad = $('button', 'sb-btn ghost sm sb-noprint', '＋ Thêm'); ad.type = 'button'; ad.addEventListener('click', E[1]); hh.append(ad); }
      c.append(hh);
      const box = $('div', 'sb-tw'), t = $('table', 'sb-t sb-kh'), tr0 = $('tr'); heads.forEach(([l, cl]) => tr0.append($('th', cl || '', l))); if (E) tr0.append($('th', 'x', '')); const th = $('thead'); th.append(tr0); t.append(th);
      const tb = $('tbody'); rows.forEach((r, i) => { const tr = $('tr', r.cls || ''); tr.append($('td', 'n', String(i + 1))); r.cells.forEach(([v, cl]) => { const td = $('td', cl || ''); if (v instanceof Node) td.append(v); else td.textContent = v; tr.append(td); });
        if (r.it && r.it.gx) tr.title = 'Người được chia sẻ nhập: ' + r.it.gx;
        if (E) { const x = $('td', 'x'), ok = $('button', 'sb-btn ghost sm', '✓ Xong'); ok.type = 'button'; ok.title = 'Đánh dấu đã xong'; ok.addEventListener('click', () => { E[0](r.it); save(); render(true); toast('✓ Đã đánh xong'); }); x.append(ok); tr.append(x); }
        else if (!GL() && !(HD && HD.on)) { tr.tabIndex = 0; tr.title = tr.title || 'Bấm để mở ở mục ' + go[1]; const open = () => { tab = go[0]; render(true); }; tr.addEventListener('click', open); tr.addEventListener('keydown', e => { if (e.key === 'Enter') open(); }); }
        tb.append(tr); });
      if (!rows.length) { const tr = $('tr'), td = $('td', 'sb-none', empty); td.colSpan = heads.length + (E ? 1 : 0); tr.append(td); tb.append(tr); }
      t.append(tb); box.append(t); c.append(box); host.append(c); };
    const dueTag = x => x < d ? $('b', 'sb-due late', 'Trễ ' + days(x, d) + ' ngày') : x === d ? $('b', 'sb-due today', 'Hôm nay') : x === addD(d, 1) ? $('b', 'sb-due tmr', 'Mai') : '';
    grid('🏗️ Thi công', [['STT', 'n'], ['Hạng mục'], ['Thời gian', 'dt'], ['KH %', 'r'], ['Thực tế %', 'r'], ['Tình trạng', 'st']],
      K.P.map(p => { const [c, l] = pState(p); return { cls: c === 'late' ? 'late lateBg' : '', cells: [[plab(p)], [fd(p.s) + ' → ' + fd(p.e), 'dt'], [planPct(p, b) + '%', 'r'], [num(p.pct) + '%', 'r'], [$('span', 'sb-st ' + c, p.s >= a && p.s > d ? 'Bắt đầu ' + fd(p.s) : l), 'st']] }; }),
      ['plan', 'Tiến độ'], 'Không có hạng mục nào thi công');
    grid('✅ Công việc', [['STT', 'n'], ['Công việc'], ['Bộ phận'], ['Người phụ trách'], ['Hạn', 'dt'], ['', 'st']],
      K.T.map(t => ({ it: t, cls: t.due < d ? 'late lateBg dueLate' : t.due === d ? 'dueToday' : '', cells: [[(t.pri === 'cao' ? '🔴 ' : '') + (t.t || '')], [catName(catOf(t))], [t.who || '–'], [dowLb(t.due), 'dt'], [dueTag(t.due), 'st']] })),
      ['task', 'Công việc'], 'Không có việc nào tới hạn');
    grid('⚠️ Cần giải quyết', [['STT', 'n'], ['Vấn đề'], ['Đề xuất xử lý'], ['Người chịu TN'], ['Hạn', 'dt'], ['', 'st']],
      K.I.map(x => ({ it: x, cls: x.due < d ? 'late lateBg' : '', cells: [[String(x.t || '').split('\n')[0]], [String(x.prop || '').split('\n')[0]], [x.who || '–'], [dowLb(x.due), 'dt'], [dueTag(x.due), 'st']] })),
      ['issue', 'Vấn đề'], 'Không có vấn đề nào cần giải quyết');
    grid('🧱 Vật tư cần về', [['STT', 'n'], ['Vật tư'], ['Người đề xuất'], ['Số lượng', 'r'], ['Cho hạng mục'], ['Nhà cung cấp'], ['Cần ngày', 'dt'], ['Trạng thái', 'st']],
      K.M.map(m => ({ it: m, cls: m.need < d ? 'late lateBg' : '', cells: [[m.name || ''], [m.by || '–'], [(m.qty ? m.qty + ' ' : '') + (m.unit || ''), 'r'], [m.for || '–'], [m.sup || '–'], [dowLb(m.need), 'dt'], [m.need < d ? $('b', 'sb-due late', 'Trễ ' + days(m.need, d) + ' ngày') : lbl(MST, m.st), 'st']] })),
      ['mat', 'Vật tư'], 'Không có vật tư nào cần về');
    if (WK) { const ft = rpFoot(); doc.append(ft); HD.put(W, doc); }
  }
  // V1.5.13: B. Công việc thi công – chưa nhập thì tự lấy theo Kế hoạch của chính ngày đó (hạng mục đang thi công + việc tới hạn)
  const sdLate = x => (x.st === 'tr' || x.st === 've' || x.st === 'tl') && x.due && x.due < today();
  const qaBad = x => x.res === 'ko' || (x.type === 'ncr' && x.res !== 'kp' && x.res !== 'dat');
  const autoQa = (S, day) => (S.qas || []).filter(x => x.d === day && String(x.t || '').trim()).map(x => (lbl(QTYPE, x.type) ? lbl(QTYPE, x.type) + ': ' : '') + String(x.t).trim().split('\n')[0] + (x.res && x.res !== 'cho' ? ' – ' + lbl(QRES, x.res) : ''));   // V1.6.4: C. Nghiệm thu tự gợi ý từ Hồ sơ QA/QC
  const qaText = (S, L) => String(L.qa || '');   // V2.1.7: C không tự điền – Hồ sơ QA/QC chỉ là gợi ý bấm thêm
  const autoWork = (S, day) => [...S.plan.filter(p => p.s && p.e && p.s <= day && day <= p.e && num(p.pct) < 100).map(p => plab(p)),
    ...S.tasks.filter(t => t.st !== 'done' && t.due === day).map(t => (t.t || '') + (t.who ? ' (' + t.who + ')' : ''))].filter(x => x.trim());
  const prevWorkLog = (S, day) => S.logs.filter(l => l.d < day && l.workSet && String(l.work || '').trim()).sort((a, b) => a.d < b.d ? 1 : -1)[0] || null;   // V2.1.7: báo cáo ngày gần nhất đã nhập tay
  const prevWork = (S, day) => { const P = prevWorkLog(S, day); return P ? String(P.work).split('\n').map(x => x.trim()).filter(Boolean) : []; };
  const workText = (S, L) => L.workSet || String(L.work || '').trim() ? String(L.work || '') : prevWork(S, L.d).join('\n');   // V2.1.7: mặc định = báo cáo hôm trước (nhập tay); Kế hoạch chỉ gợi ý
  // V1.5.14: mục nhập kiểu todo dùng chung cho B (tự lấy theo kế hoạch), C, D (tự nhập)
  const workList = (S, L, ensure) => { const P = prevWorkLog(S, L.d); return lineList(S, L, ensure, 'work', P ? () => prevWork(S, L.d) : null, null, P ? 'báo cáo ngày ' + fdFull(P.d) : '', () => autoWork(S, L.d), 'Kế hoạch'); };
  function lineList(S, L, ensure, k, autoFn, ph, srcLb = 'Kế hoạch', sugFn, sugLb) {   // V2.1.7: sugFn = gợi ý bấm ＋ để thêm (không tự điền)
    const w = $('div', 'sb-wl'), setK = k + 'Set';
    const cur = () => autoFn && !L[setK] && !String(L[k] || '').trim() ? autoFn().join('\n') : String(L[k] || '');
    let lines = cur().split('\n').map(x => x.replace(/^[-•+–*]\s*/, '').trim()).filter(Boolean);
    const commit = () => { ensure(); L[k] = lines.filter(x => x.trim()).join('\n'); L[setK] = 1; save(); };
    const draw = (focusI) => {
      w.textContent = '';
      if (autoFn && !L[setK] && !String(L[k] || '').trim() && lines.length) w.append($('div', 'sb-note sb-noprint', '📋 Lấy theo ' + srcLb + ' – sửa, xoá ✕ hoặc thêm tuỳ ý.'));
      const u = $('ol', 'sb-wli');
      lines.forEach((x, i) => { const li = $('li'), inp = $('input', 'sb-in'); inp.value = x; inp.setAttribute('aria-label', 'Công việc ' + (i + 1)); if (RO) inp.readOnly = true;
        inp.addEventListener('change', () => { lines[i] = inp.value.trim(); if (!lines[i]) lines.splice(i, 1); commit(); draw(); });
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); lines[i] = inp.value.trim(); lines.splice(i + 1, 0, ''); draw(i + 1); } });
        li.append(inp); if (!RO) { const x2 = $('button', 'sb-rpx', '✕'); x2.type = 'button'; x2.title = 'Xoá dòng này'; x2.setAttribute('aria-label', 'Xoá: ' + x); x2.addEventListener('click', () => { lines.splice(i, 1); commit(); draw(); }); li.append(x2); }
        u.append(li); });
      if (!RO) { const li = $('li', 'sb-wnew'), ni = $('input', 'sb-in'); ni.placeholder = ph || '＋ Gõ thêm việc rồi Enter…'; ni.setAttribute('aria-label', (ph || 'Thêm công việc').replace(/^＋\s*/, ''));
        const addIt = () => { const v = ni.value.trim(); ni.value = ''; if (!v) return; lines.push(v); commit(); draw('new'); };
        ni.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addIt(); } }); ni.addEventListener('change', addIt); li.append(ni); u.append(li); }
      else if (!lines.length) u.append($('li', 'sb-none', 'Chưa có việc nào'));
      w.append(u);
      if (!RO && sugFn) { const have = new Set(lines.map(x => x.trim().toLowerCase())), sg = sugFn().filter(x => x.trim() && !have.has(x.trim().toLowerCase()));   // V2.1.7: gợi ý – bấm để thêm
        if (sg.length) { const r = $('div', 'sb-sug sb-noprint'); r.append($('span', 'sb-sugl', '💡 Gợi ý theo ' + sugLb + ':'));
          sg.forEach(x => { const b = $('button', 'sb-sugb', '＋ ' + x); b.type = 'button'; b.title = 'Thêm vào danh sách'; b.addEventListener('click', () => { lines.push(x); commit(); draw(); }); r.append(b); }); w.append(r); } }
      if (!RO && autoFn) { const r = $('div', 'sb-row sb-noprint'), re = $('button', 'sb-btn ghost sm', '↺ Lấy lại theo ' + srcLb); re.type = 'button';
        re.addEventListener('click', () => { lines = autoFn(); ensure(); L[k] = ''; delete L[setK]; save(); draw(); toast('↺ Đã lấy lại theo ' + srcLb); });
        r.append(re); w.append(r); }
      if (focusI != null) { const x = focusI === 'new' ? w.querySelector('.sb-wnew input') : w.querySelectorAll('.sb-wli input')[focusI]; if (x) x.focus(); }
    };
    draw(); return w;
  }
  function planNext(S, day) {
    const t1 = addD(day, 1), out = [];
    S.plan.filter(p => p.s && p.e && p.s <= t1 && t1 <= p.e && num(p.pct) < 100).forEach(p => out.push('Thi công: ' + plab(p)));
    S.tasks.filter(t => t.st !== 'done' && t.due && t.due <= t1).forEach(t => out.push('Công việc: ' + (t.t || '') + (t.who ? ' (' + t.who + ')' : '')));
    S.issues.filter(x => x.st !== 'dong' && x.due && x.due <= t1).forEach(x => out.push('Giải quyết: ' + String(x.t || '').split('\n')[0] + (x.who ? ' (' + x.who + ')' : '')));
    return out;
  }
  // V1.5.10: báo cáo ngày theo mẫu anh Nhật – A. Nhân lực (từ bảng Quân số) · B. Công việc thi công · C. Nghiệm thu · D. Vướng mắc (+ E. Vật tư, F. Kế hoạch ngày mai khi có)
  function dayReport(S, L) {   // V1.5.10: đổi tên – trùng tên với report(W, S) của tab Báo cáo nên trước đây chép báo cáo ngày bị lỗi
    const bl = (t, none) => { const a = String(t || '').split('\n').map(x => x.trim()).filter(Boolean); return a.length ? a.map(x => /^[-•+–*]/.test(x) ? x.replace(/^[•+–*]\s*/, '- ') : '- ' + x) : (none ? ['- ' + none] : []); };
    const nm = String(S.name || '').trim(), proj = /^dự án/i.test(nm) ? nm : 'Dự án ' + nm;
    const Q = dayQS(S, L.d, L), qs = qsZalo(S, L.d, Q).split('\n').slice(1);
    const out = ['Báo cáo công việc ngày ' + fdFull(L.d) + ' - ' + proj, 'Thời tiết: ' + String(L.wx || '').replace(/^[^\p{L}\d]+/u, '').trim(),
      'A. Nhân lực: ' + Q.T + ' người', ...qs, 'B. Công việc thi công:', ...bl(workText(S, L), 'Không'), 'C. Nghiệm thu', ...bl(qaText(S, L), 'Không'), 'D. Vướng mắc & đề xuất', ...bl(L.issue, 'Không')];
    // V1.5.13: báo cáo ngày chỉ A–D (kế hoạch, vật tư xem ở tab 🗓️ Kế hoạch)
    return out.join('\n');
  }
  // V1.5.10: báo cáo ngày SỬA ĐƯỢC trước khi gửi – bản đã sửa lưu theo ngày (L.rep); ↺ tạo lại từ dữ liệu mới nhất
  function repDlg(S, L) {
    let ta;
    const d = dialog('📋 Báo cáo công việc ngày ' + fdFull(L.d), b => {
      ta = $('textarea', 'sb-in sb-ta sb-repta'); ta.rows = 22; ta.value = L.rep || dayReport(S, L); ta.setAttribute('aria-label', 'Nội dung báo cáo ngày'); if (RO) ta.readOnly = true; b.append(ta);
      const row = $('div', 'sb-row');
      if (L.rep) row.append($('span', 'sb-note', '✏️ Bản đã sửa tay – lưu lúc ' + new Date(L.repAt || Date.now()).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })));
      if (!RO) { const re = $('button', 'sb-btn ghost sm', '↺ Tạo lại từ dữ liệu'); re.type = 'button'; re.title = 'Bỏ bản sửa tay, lấy lại theo Quân số / nhật ký mới nhất'; re.addEventListener('click', () => { ta.value = dayReport(S, L); delete L.rep; delete L.repAt; save(); toast('↺ Đã tạo lại báo cáo'); }); row.append(re); }
      b.append(row);
    }, () => { const v = ta.value.trim(); if (!RO) { if (v && v !== dayReport(S, L).trim()) { L.rep = v; L.repAt = Date.now(); } else { delete L.rep; delete L.repAt; } save(); }
      navigator.clipboard.writeText(v).then(() => toast('📋 Đã lưu & chép – dán vào Zalo / tin nhắn'), () => { ta.select(); toast('Bấm Ctrl+C để chép'); }); return true; }, '💾 Lưu & 📋 Chép gửi Zalo');
    setTimeout(() => { if (ta) { ta.focus(); ta.setSelectionRange(0, 0); ta.scrollTop = 0; } }, 30);
    return d;
  }
  async function addPhotos(L, files) {
    let n = 0;
    for (const f of files) {
      if (!/^image\//.test(f.type)) continue;
      try { const bm = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(bm.width, bm.height)), cv = document.createElement('canvas');
        cv.width = Math.round(bm.width * k); cv.height = Math.round(bm.height * k); cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height);
        (L.photos = L.photos || []).push(cv.toDataURL('image/jpeg', .74)); n++; } catch {}
    }
    if (n) { save(); render(true); toast('📷 Đã thêm ' + n + ' ảnh'); }
  }
  function lightbox(src) { const bg = $('div', 'sb-dlg sb-lb'), im = document.createElement('img'); im.src = photoSrc(src); im.alt = 'Ảnh hiện trường'; bg.append(im); bg.addEventListener('click', () => bg.remove()); document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { bg.remove(); document.removeEventListener('keydown', k); } }); root.append(bg); }
  function log(W, S) {
    const d = today(), h = sec(W, '📓 Nhật ký thi công', 'Mỗi ngày 1 trang – nhân lực tự lấy theo tổ đội, chép báo cáo gửi Zalo 1 chạm');
    const b = $('button', 'sb-btn sm', S.logs.some(l => l.d === d) ? '📓 Mở nhật ký hôm nay' : '＋ Ghi nhật ký hôm nay'); b.type = 'button'; b.addEventListener('click', () => openLog(S, d));
    const od = $('input', 'sb-in'); od.type = 'date'; od.title = 'Ghi bù ngày khác'; od.setAttribute('aria-label', 'Ghi nhật ký ngày khác'); od.addEventListener('change', () => od.value && openLog(S, od.value));
    if (!RO) h.append(b, od);
    const L0 = S.logs.slice().sort((a, b) => a.d < b.d ? 1 : -1);
    if (!L0.length) { W.append($('div', 'sb-emptybig', 'Chưa có nhật ký nào. Bấm “＋ Ghi nhật ký hôm nay” để bắt đầu.')); return; }
    if (!openLogId || !S.logs.some(l => l.id === openLogId)) openLogId = L0[0].id;
    L0.forEach(L => {
      const open = L.id === openLogId, c = $('section', 'sb-log' + (open ? ' open' : ''));
      const hd = $('button', 'sb-logh'); hd.type = 'button'; hd.setAttribute('aria-expanded', String(open));
      hd.append($('b', '', fdFull(L.d) + (L.d === d ? ' · Hôm nay' : '')), $('span', '', (L.wx || '') + ' · 👷 ' + (bchOf(L) + crewOf(L)) + ' người' + (L.photos && L.photos.length ? ' · 📷 ' + L.photos.length : '')), $('small', '', (L.work || '').split('\n')[0].slice(0, 90)));
      hd.addEventListener('click', () => { openLogId = open ? '' : L.id; render(true); }); c.append(hd);
      if (open) {
        const bd = $('div', 'sb-logb'), g = $('div', 'sb-fg');
        g.append(lab('Ngày', field(L, { k: 'd', lb: 'Ngày', t: 'date' })), lab('Thời tiết', field(L, { k: 'wx', lb: 'Thời tiết', t: 'sel', o: WX.map(w => [w, w]) })));
        bd.append(g);
        const cw = $('div', 'sb-crew'); cw.append($('div', 'sb-fl', '👷 Nhân lực theo tổ đội (người)'));
        const cg = $('div', 'sb-crewg'); L.crew = L.crew || {};
        S.teams.forEach(t => { const o = { v: L.crew[t.id] || '' }; const el = field(o, { k: 'v', lb: t.name, t: 'num', ph: '0', rr: false, on: () => { L.crew[t.id] = num(o.v); tot.textContent = 'Tổng: ' + crewOf(L) + ' người'; } }); cg.append(lab(t.name, el)); });
        cg.append(lab('Khác / lẻ', field(L, { k: 'other', lb: 'Khác', t: 'num', ph: '0', rr: false, on: () => { tot.textContent = 'Tổng: ' + crewOf(L) + ' người'; } })));
        const tot = $('b', 'sb-tot', 'Tổng: ' + crewOf(L) + ' người'); cw.append(cg, tot);
        if (!S.teams.length) cw.append($('div', 'sb-note', 'Thêm tổ đội ở mục 👷 Nhân lực để chấm người theo tổ.'));
        bd.append(cw);
        const g2 = $('div', 'sb-fg');
        [['work', 'B. Công việc thi công', 4], ['qa', 'C. Nghiệm thu', 2], ['issue', 'D. Vướng mắc', 2], ['mat', 'E. Vật tư nhập về / sử dụng', 2], ['next', 'F. Kế hoạch ngày mai', 2]].forEach(([k, lb, rows]) => g2.append(lab(lb, field(L, { k, lb, t: 'area', rows, rr: false }), true)));
        bd.append(g2);
        const ph = $('div', 'sb-photos'); ph.append($('div', 'sb-fl', '📷 Hình ảnh hiện trường'));
        const pg = $('div', 'sb-pg');
        (L.photos || []).forEach((src, i) => { const f = $('figure', 'sb-ph1'), im = document.createElement('img'); im.src = photoSrc(src); im.alt = 'Ảnh ' + (i + 1); im.loading = 'lazy'; im.addEventListener('click', () => lightbox(src));
          const x = $('button', 'sb-phx', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Xoá ảnh'); x.addEventListener('click', () => { L.photos.splice(i, 1); save(); render(true); }); f.append(im, x); pg.append(f); });
        const up = $('label', 'sb-phadd'), fi = $('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.multiple = true; fi.addEventListener('change', () => addPhotos(L, [...fi.files]));
        up.append(fi, $('span', '', '＋ Thêm ảnh'), $('small', '', 'hoặc kéo ảnh / Ctrl+V'));
        if (!RO) pg.append(up); else if (L.pc) pg.append($('div', 'sb-note', '📷 ' + L.pc + ' ảnh – xem trên máy tính')); if (!RO || L.pc) { ph.append(pg); bd.append(ph); }
        bd.addEventListener('dragover', e => { e.preventDefault(); e.stopPropagation(); }); bd.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); addPhotos(L, [...e.dataTransfer.files]); });
        bd.addEventListener('paste', e => { const f = [...(e.clipboardData && e.clipboardData.files || [])]; if (f.length) { e.preventDefault(); addPhotos(L, f); } });
        const ft = $('div', 'sb-logf');
        const cp = $('button', 'sb-btn sm', '📋 Báo cáo ngày'); cp.type = 'button'; cp.addEventListener('click', () => repDlg(S, L));
        const iss = $('button', 'sb-btn ghost sm', '⚠️ Đưa sự cố vào Vấn đề'); iss.type = 'button'; iss.addEventListener('click', () => { if (!(L.issue || '').trim()) return toast('Chưa ghi sự cố'); S.issues.push({ id: uid(), d: L.d, type: 'ht', t: L.issue.trim(), prop: '', who: '', due: addD(L.d, 2), st: 'mo', res: '' }); save(); toast('⚠️ Đã thêm vào mục Vấn đề'); });
        const sp = $('div'); sp.style.flex = '1';
        ft.append(cp, iss, sp, delBtn(() => { S.logs = S.logs.filter(x => x !== L); save(); render(true); }));
        if (!RO) bd.append(ft); c.append(bd);
      }
      W.append(c);
    });
  }

  // ---------- 👷 NHÂN LỰC ----------
  // V1.5.8: 📋 BẢNG QUÂN SỐ NGÀY – I. Ban chỉ huy · II. Tổ đội · III. Công nhật. Thêm / sửa / xoá dòng ngay trong bảng (không còn bảng khai báo).
  // Ngày mới tự điền giống ngày gần nhất đã điểm danh (mặc định cho lần sau). Ghi thẳng vào Nhật ký ngày đó. Dưới cùng tổng hợp cả tháng.
  let rollD = '', rollM = '';
  const ROLES0 = [['CHT', 'Chỉ huy trưởng'], ['QA/QC', 'Kỹ sư QA/QC'], ['Shop', 'Kỹ sư Shopdrawing'], ['QS', 'Kỹ sư QS'], ['Hiện trường', 'Kỹ sư hiện trường']];
  const rolesOf = S => { if (!Array.isArray(S.roles)) S.roles = ROLES0.map(([n, f]) => ({ id: uid(), name: n + ' – ' + f, def: 1 })); S.roles.forEach(r => { if (r.full) { if (!String(r.name || '').includes(r.full)) r.name = (r.name ? r.name + ' – ' : '') + r.full; delete r.full; } }); return S.roles; };
  const dwOf = S => { if (!Array.isArray(S.dayers)) S.dayers = [{ id: 'cn0', name: 'Công nhật', job: '' }]; return S.dayers; };
  const teamName = tm => { const n = (tm.name || '(chưa đặt tên)').trim(); return /^tổ\b/i.test(n) ? n : 'Tổ ' + n; };
  const shortRole = r => String(r.name || '').split(/\s+[–-]\s+/)[0] || '?';
  const dwVal = (L, x) => L ? (L.dw ? num(L.dw[x.id]) : (x.id === 'cn0' ? num(L.other) : 0)) : 0;
  const dwJob = (L, x) => L ? (L.dwJob && L.dwJob[x.id] != null ? L.dwJob[x.id] : (x.id === 'cn0' && L.otherJob != null ? L.otherJob : null)) : null;
  // số đang hiện của 1 ngày: đã điểm danh → lấy trong nhật ký; chưa → giống ngày gần nhất đã điểm danh (không có thì số mặc định ban đầu)
  function dayQS(S, d, L) {
    const R = rolesOf(S), DW = dwOf(S), done = !!(L && L.bch);
    const P = done ? null : S.logs.filter(l => l.bch && l.d < d).sort((a, b) => a.d < b.d ? 1 : -1)[0] || null;
    const bch = R.map(r => ({ r, n: done ? num(L.bch[r.id]) : P && (r.id in P.bch) ? num(P.bch[r.id]) : num(r.def) }));
    const crew = S.teams.map(tm => {
      const fromL = L && L.crew && (tm.id in L.crew), n = fromL ? num(L.crew[tm.id]) : done ? 0 : P && P.crew && (tm.id in P.crew) ? num(P.crew[tm.id]) : num(tm.def);
      const job = L && L.job && L.job[tm.id] != null ? L.job[tm.id] : P && P.job && P.job[tm.id] != null ? P.job[tm.id] : (tm.scope || '');
      return { tm, n, job }; });
    const dw = DW.map(x => ({ x, n: done || (L && L.dw) ? dwVal(L, x) : P ? dwVal(P, x) : 0, job: dwJob(L, x) ?? dwJob(P, x) ?? (x.job || '') }));
    const B = bch.reduce((a, o) => a + o.n, 0), C = crew.reduce((a, o) => a + o.n, 0), K = dw.reduce((a, o) => a + o.n, 0);
    return { done, bch, crew, dw, B, C, K, T: B + C + K };
  }
  function qsZalo(S, d, Q) {
    const L = ['📋 Quân số ngày ' + fdFull(d) + ': ' + Q.T + ' người'];
    L.push('1. Ban chỉ huy: ' + Q.B + ' người' + (Q.B ? ': ' + Q.bch.filter(o => o.n).map(o => o.n + ' ' + shortRole(o.r) + (String(o.r.who || '').trim() ? ' (' + String(o.r.who).trim() + ')' : '')).join(', ')   /* V2.2.66: kèm tên người trong Ban chỉ huy */ : ''));
    L.push('2. Tổ đội: ' + Q.C + ' người'); Q.crew.filter(o => o.n).forEach(o => L.push('– ' + teamName(o.tm) + (String(o.job).trim() ? ' (' + String(o.job).trim() + ')' : '') + ': ' + o.n + ' người'));
    const W = Q.dw.filter(o => o.n);
    if (W.length === 1 && /^công nhật$/i.test(String(W[0].x.name || '').trim())) L.push('3. Công nhật: ' + Q.K + ' người' + (String(W[0].job).trim() ? ': ' + String(W[0].job).trim() : ''));
    else { L.push('3. Công nhật: ' + Q.K + ' người'); W.forEach(o => L.push('– ' + (o.x.name || 'Công nhật') + (String(o.job).trim() ? ' (' + String(o.job).trim() + ')' : '') + ': ' + o.n + ' người')); }
    return L.join('\n');
  }
  function rollCall(W, S) {
    const d = today(); if (!rollD || rollD > d) rollD = d;
    const h = sec(W, '📋 Quân số ngày ' + fdFull(rollD), 'Ngày mới tự điền giống ngày gần nhất – chỉ chỉnh chỗ khác · ghi thẳng vào Nhật ký ngày đó');
    const di = $('input', 'sb-in'); di.type = 'date'; di.value = rollD; di.max = d; di.setAttribute('aria-label', 'Ngày điểm danh'); di.title = 'Điểm danh ngày khác';
    di.addEventListener('change', () => { if (di.value) { rollD = di.value; render(true); } });
    let L = S.logs.find(l => l.d === rollD);
    const Q = dayQS(S, rollD, L);
    const commit = () => {   // lưu toàn bộ số đang hiện vào nhật ký ngày đó
      if (!L) { L = { id: uid(), d: rollD, wx: WX[0], crew: {}, other: 0, work: '', mat: '', issue: '', next: '', photos: [] }; S.logs.push(L); }
      L.bch = {}; Q.bch.forEach(o => { L.bch[o.r.id] = o.n; }); delete L.bchT; L.crew = L.crew || {}; L.job = L.job || {};
      Q.crew.forEach(o => { if (o.n) L.crew[o.tm.id] = o.n; else delete L.crew[o.tm.id]; L.job[o.tm.id] = o.job; });
      L.dw = {}; L.dwJob = {}; Q.dw.forEach(o => { L.dw[o.x.id] = o.n; L.dwJob[o.x.id] = o.job; }); L.other = Q.dw.reduce((a, o) => a + o.n, 0); delete L.otherJob;
      Q.done = true; save();
    };
    const cp = $('button', 'sb-btn sm', '📋 Chép gửi Zalo'); cp.type = 'button';
    cp.addEventListener('click', async () => { const t = qsZalo(S, rollD, Q); try { await navigator.clipboard.writeText(t); toast('📋 Đã chép quân số – dán vào Zalo'); } catch { dialog('📋 Quân số', b => { const ta = $('textarea', 'sb-in sb-ta'); ta.rows = 10; ta.value = t; b.append(ta); }, () => {}, 'Đóng'); } });
    if (!RO) h.append(di); h.append(cp);
    const box = $('div', 'sb-tw'), t = $('table', 'sb-t sb-qs'), th = $('thead'), hr = $('tr');
    [['STT', 'n'], ['Chức vụ / Tổ đội', 'nm'], ['Công việc hôm nay', 'job'], ['Số người', 'qty'], ['', 'x']].forEach(([l, c]) => hr.append($('th', c, l))); th.append(hr); t.append(th);
    const tb = $('tbody'); t.append(tb);
    const subs = {}, tot = $('td', 'qty'), st = $('span', 'sb-qsst');
    const focusNew = id => setTimeout(() => { const x = root.querySelector('.sb-qs tr[data-id="' + id + '"] td.nm input'); if (x) { x.focus(); x.select(); } }, 60);
    const head = (k, roman, name, addFn, addLb) => { const tr = $('tr', 'qsg'); tr.append($('td', 'n', roman)); const nm = $('td', 'nm'); nm.colSpan = 2; nm.append($('span', '', name));
      if (addFn && !RO) { const b = $('button', 'sb-gadd', '＋'); b.type = 'button'; b.title = addLb; b.setAttribute('aria-label', addLb); b.addEventListener('click', addFn); nm.append(b); }
      tr.append(nm); subs[k] = $('td', 'qty', ''); tr.append(subs[k], $('td', 'x')); tb.append(tr); };
    const upd = () => { Q.B = Q.bch.reduce((a, o) => a + o.n, 0); Q.C = Q.crew.reduce((a, o) => a + o.n, 0); Q.K = Q.dw.reduce((a, o) => a + o.n, 0); Q.T = Q.B + Q.C + Q.K;
      subs.b.textContent = Q.B + ' người'; subs.c.textContent = Q.C + ' người'; subs.k.textContent = Q.K + ' người'; tot.textContent = Q.T + ' người';
      st.textContent = Q.done ? '✓ Đã điểm danh' : 'Chưa điểm danh – đang hiện số ngày gần nhất'; st.className = 'sb-qsst ' + (Q.done ? 'ok' : 'wait'); };
    const qty = (o, lb) => { const w = $('div', 'sb-qsn'), mi = $('button', 'sb-qsb', '−'), pl = $('button', 'sb-qsb', '+'), inp = $('input', 'sb-in'); mi.type = pl.type = 'button'; inp.inputMode = 'numeric'; inp.value = String(o.n); inp.setAttribute('aria-label', 'Số người ' + lb);
      mi.setAttribute('aria-label', 'Bớt 1 – ' + lb); pl.setAttribute('aria-label', 'Thêm 1 – ' + lb);
      if (RO) { inp.readOnly = true; mi.disabled = pl.disabled = true; }
      const put = v => { o.n = Math.max(0, Math.round(num(v))); inp.value = String(o.n); commit(); upd(); };
      mi.addEventListener('click', () => put(o.n - 1)); pl.addEventListener('click', () => put(o.n + 1)); inp.addEventListener('change', () => put(inp.value)); inp.addEventListener('focus', () => inp.select());
      w.append(mi, inp, pl); return w; };
    const txt = (get, set, ph, lb) => { const i = $('input', 'sb-in'); i.value = get() || ''; i.placeholder = RO ? '' : ph; i.setAttribute('aria-label', lb); if (RO) i.readOnly = true; i.addEventListener('change', () => set(i.value.trim())); return i; };
    const row = (id, no, nameEl, jobEl, o, lb, del) => { const tr = $('tr'); tr.dataset.id = id; const nm = $('td', 'nm'), jb = $('td', 'job'), q = $('td', 'qty'), x = $('td', 'x');
      nm.append(nameEl); if (jobEl) jb.append(jobEl); q.append(qty(o, lb)); if (!RO && del) x.append(delBtn(del));
      tr.append($('td', 'n', String(no)), nm, jb, q, x); tb.append(tr); };
    // I. Ban chỉ huy
    head('b', 'I', 'BAN CHỈ HUY', () => { const r = { id: uid(), name: '', def: 1 }; rolesOf(S).push(r); save(); render(true); focusNew(r.id); }, 'Thêm chức vụ');
    Q.bch.forEach((o, i) => row(o.r.id, i + 1, txt(() => o.r.name, v => { o.r.name = v; save(); }, 'Chức vụ (vd: An toàn)', 'Chức vụ'), txt(() => o.r.who, v => { o.r.who = v; rememberWho(v); save(); }, 'Họ tên (không bắt buộc)', 'Họ tên'), o, shortRole(o.r),
      () => { S.roles.splice(S.roles.indexOf(o.r), 1); save(); render(true); }));
    // II. Tổ đội
    head('c', 'II', 'TỔ ĐỘI', () => { const tm = { id: uid(), name: '', lead: '', phone: '', scope: '', def: 0, rate: 0 }; S.teams.push(tm); save(); render(true); focusNew(tm.id); }, 'Thêm tổ đội');
    Q.crew.forEach((o, i) => row(o.tm.id, i + 1, txt(() => o.tm.name, v => { o.tm.name = v; save(); }, 'Tên tổ (vd: Mr Bình)', 'Tên tổ'), txt(() => o.job, v => { o.job = v; if (!o.tm.scope) o.tm.scope = v; commit(); }, 'Việc hôm nay (vd: cốp pha dầm sàn tầng 3)', 'Việc hôm nay'), o, teamName(o.tm),
      () => { S.teams.splice(S.teams.indexOf(o.tm), 1); save(); render(true); }));
    if (!S.teams.length) { const tr = $('tr'), td = $('td', 'sb-none', 'Chưa có tổ đội – bấm ＋ ở dòng “II. TỔ ĐỘI”'); td.colSpan = 5; tr.append(td); tb.append(tr); }
    // III. Công nhật
    head('k', 'III', 'CÔNG NHẬT', () => { const x = { id: uid(), name: '', job: '' }; dwOf(S).push(x); save(); render(true); focusNew(x.id); }, 'Thêm dòng công nhật');
    Q.dw.forEach((o, i) => row(o.x.id, i + 1, txt(() => o.x.name, v => { o.x.name = v; save(); }, 'Tên / nhóm (vd: Phụ hồ)', 'Tên công nhật'), txt(() => o.job, v => { o.job = v; commit(); }, 'Làm việc gì (vd: dọn vệ sinh, vận chuyển vật tư)', 'Việc hôm nay'), o, o.x.name || 'Công nhật',
      () => { S.dayers.splice(S.dayers.indexOf(o.x), 1); save(); render(true); }));
    const tf = $('tfoot'), fr = $('tr', 'qstot'), fl = $('td', 'nm', 'TỔNG QUÂN SỐ'); fl.colSpan = 3; fl.append(st); fr.append(fl, tot, $('td', 'x')); tf.append(fr); t.append(tf);
    upd(); box.append(t); W.append(box);
    if (!Q.done && !RO) { const ok = $('button', 'sb-btn', '✓ Xác nhận quân số ' + fdFull(rollD)); ok.type = 'button'; ok.addEventListener('click', () => { commit(); upd(); toast('✓ Đã điểm danh ' + fdFull(rollD)); render(true); }); const r = $('div', 'sb-row sb-qsok'); r.append(ok, $('span', 'sb-note', 'Bấm nếu số đã đúng – hoặc chỉnh số ở bảng, HaoHao tự lưu.')); W.append(r); }
  }
  // ---- tổng hợp tháng – NHẬP THẲNG: bấm ô ngày gõ số người (Enter / Tab sang ngày kế), ＋ thêm tổ / công nhật, ghi chú đội làm gì ----
  function monthSum(W, S) {
    const d = today(); if (!rollM) rollM = d.slice(0, 7);
    const [yy, mm] = rollM.split('-').map(Number), nd = new Date(yy, mm, 0).getDate(), D = Array.from({ length: nd }, (_, i) => rollM + '-' + String(i + 1).padStart(2, '0'));
    const h = sec(W, '📊 Quân số tháng ' + mm + '/' + yy, 'Bấm ô ngày gõ số người – Enter / Tab sang ngày kế · tự lưu vào Nhật ký từng ngày');
    const nav = $('div', 'sb-row'), pv = $('button', 'sb-btn ghost sm', '‹'), nx = $('button', 'sb-btn ghost sm', '›'); pv.type = nx.type = 'button'; pv.setAttribute('aria-label', 'Tháng trước'); nx.setAttribute('aria-label', 'Tháng sau');
    const mv = k => { const x = new Date(yy, mm - 1 + k, 1); rollM = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); render(true); };
    pv.addEventListener('click', () => mv(-1)); nx.addEventListener('click', () => mv(1)); nav.append(pv, nx); h.append(nav);
    const logOf = (x, mk) => { let L = S.logs.find(l => l.d === x); if (!L && mk) { L = { id: uid(), d: x, wx: WX[0], crew: {}, other: 0, work: '', mat: '', issue: '', next: '', photos: [] }; S.logs.push(L); } return L; };
    const setDw = (L, id, n) => { if (!L.dw) { L.dw = {}; if (num(L.other)) L.dw.cn0 = num(L.other); } if (n) L.dw[id] = n; else delete L.dw[id]; L.other = Object.values(L.dw).reduce((a, v) => a + num(v), 0); };
    // [stt, tên, công việc, lấy số, ghi số, đối tượng tên, khoá tên, khoá việc, kiểu]
    const R = [{ no: 'I', nm: 'BAN CHỈ HUY', get: L => bchOf(L), set: (L, n) => { L.bchT = n; }, cls: 'qsg bch' },
      { g: 'TỔ ĐỘI', gno: 'II', add: () => { const tm = { id: uid(), name: '', lead: '', phone: '', scope: '', def: 0, rate: 0 }; S.teams.push(tm); return tm.id; } },
      ...S.teams.map((tm, i) => ({ id: tm.id, no: String(i + 1), o: tm, nk: 'name', jk: 'scope', nph: 'Tên tổ (vd: Mr Bình)', jph: 'Đội làm gì (vd: cốp pha)', get: L => num((L.crew || {})[tm.id]), set: (L, n) => { L.crew = L.crew || {}; if (n) L.crew[tm.id] = n; else delete L.crew[tm.id]; } })),
      { g: 'CÔNG NHẬT', gno: 'III', add: () => { const x = { id: uid(), name: '', job: '' }; dwOf(S).push(x); return x.id; } },
      ...dwOf(S).map((x, i) => ({ id: x.id, no: String(i + 1), o: x, nk: 'name', jk: 'job', nph: 'Tên / nhóm (vd: Phụ hồ)', jph: 'Làm gì (vd: dọn vệ sinh)', get: L => dwVal(L, x), set: (L, n) => setDw(L, x.id, n) }))];
    const box = $('div', 'sb-tw sb-msw'), t = $('table', 'sb-t sb-ms'), hr = $('tr');
    hr.append($('th', 'n', 'STT'), $('th', 'nm', 'Chức vụ / Tổ đội'), $('th', 'jb', 'Công việc / ghi chú'));
    D.forEach(x => { const dw = new Date(x + 'T00:00').getDay(); hr.append($('th', 'c' + (dw === 0 ? ' we' : '') + (x === d ? ' td' : ''), String(+x.slice(8)))); });
    hr.append($('th', 'r', 'Tổng công')); const th = $('thead'); th.append(hr); t.append(th);
    const tb = $('tbody'), dayT = D.map(() => 0), dayCells = [], rowTot = []; let gC = 0; const gCell = $('td', 'r');
    const recalc = () => { dayT.fill(0); let g = 0; rowTot.forEach(([cells, cell]) => { let s = 0; cells.forEach((inp, i) => { const v = num(inp.value); s += v; dayT[i] += v; }); cell.textContent = String(s); g += s; }); dayCells.forEach((c, i) => { c.textContent = dayT[i] ? String(dayT[i]) : ''; }); gCell.textContent = String(g); };
    const focusNew = id => setTimeout(() => { const x = root.querySelector('.sb-ms tr[data-id="' + id + '"] td.nm input'); if (x) { x.focus(); x.select(); } }, 60);
    R.forEach(r => {
      if (r.g) { const tr = $('tr', 'qsg'), td = $('td', 'nm', ''); td.colSpan = 3; td.append($('span', '', r.g));
        if (!RO) { const b = $('button', 'sb-gadd', '＋'); b.type = 'button'; b.title = 'Thêm dòng ' + r.g.toLowerCase(); b.setAttribute('aria-label', b.title); b.addEventListener('click', () => { const id = r.add(); save(); render(true); focusNew(id); }); td.append(b); }
        const rest = $('td', ''); rest.colSpan = nd + 1; td.colSpan = 2; tr.append($('td', 'n', r.gno), td, rest); tb.append(tr); return; }
      const tr = $('tr', r.cls || ''); if (r.id) tr.dataset.id = r.id;
      const nm = $('td', 'nm'), jb = $('td', 'jb');
      if (r.o) { const ni = $('input', 'sb-in'); ni.value = r.o[r.nk] || ''; ni.placeholder = RO ? '' : r.nph; ni.setAttribute('aria-label', 'Tên'); if (RO) ni.readOnly = true; ni.addEventListener('change', () => { r.o[r.nk] = ni.value.trim(); save(); }); nm.append(ni);
        const ji = $('input', 'sb-in'); ji.value = r.o[r.jk] || ''; ji.placeholder = RO ? '' : r.jph; ji.setAttribute('aria-label', 'Công việc / ghi chú'); if (RO) ji.readOnly = true; ji.addEventListener('change', () => { r.o[r.jk] = ji.value.trim(); save(); }); jb.append(ji); }
      else nm.append($('b', '', r.nm));
      tr.append($('td', 'n', r.no), nm, jb);
      const cells = [];
      D.forEach((x, i) => { const L = logOf(x, false), v = L ? r.get(L) : 0, td = $('td', 'c' + (v ? ' has' : '') + (x === d ? ' td' : '')), inp = $('input', 'sb-mi'); inp.inputMode = 'numeric'; inp.value = v ? String(v) : '';
        inp.setAttribute('aria-label', (r.o ? (r.o[r.nk] || 'dòng ' + r.no) : r.nm) + ' ngày ' + (+x.slice(8)) + '/' + mm); if (RO) inp.readOnly = true;
        inp.addEventListener('focus', () => inp.select());
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const nx = cells[i + 1]; if (nx) nx.focus(); else inp.blur(); } });
        inp.addEventListener('change', () => { const n = Math.max(0, Math.round(num(inp.value))); inp.value = n ? String(n) : ''; const LL = logOf(x, true); r.set(LL, n); td.classList.toggle('has', !!n); save(); recalc(); });
        td.append(inp); tr.append(td); cells.push(inp); });
      const tc = $('td', 'r b'); tr.append(tc); rowTot.push([cells, tc]); tb.append(tr);
    });
    const fr = $('tr', 'sum'), fnm = $('td', 'nm'); fnm.append($('span', '', 'Cộng')); fr.append($('td', 'n', ''), fnm, $('td', 'jb', '')); D.forEach(() => { const c = $('td', 'c'); dayCells.push(c); fr.append(c); }); fr.append(gCell); tb.append(fr);
    t.append(tb); box.append(t); W.append(box); recalc();
  }
  function crew(W, S) { rolesOf(S); dwOf(S); rollCall(W, S); monthSum(W, S); }

  // ---------- 🧱 VẬT TƯ ----------
  // V1.5.3: 📁 mỗi dòng vật tư gắn 1 thư mục hồ sơ trên máy (báo giá, hợp đồng, phiếu giao…). Chọn trong cây thư mục công trình hoặc dán đường dẫn.
  function pickDir(r, S) {
    const base = (S.dir || '').replace(/[\\/]+$/, ''), sc = S.fscan && S.fscan.dir === base ? S.fscan.t : null;
    dialog('📁 Thư mục hồ sơ' + (r.name ? ' – ' + r.name : ''), b => {
      const inp = $('input', 'sb-in'); inp.value = r.dir || (base ? base + '\\' : ''); inp.placeholder = 'D:\\DU_AN\\05_VAT_TU\\Thep'; inp.setAttribute('aria-label', 'Đường dẫn thư mục');
      b.append(lab('Đường dẫn thư mục trên máy', inp, true));
      if (!base) { b.append($('p', 'sb-p', 'Mẹo: đặt Thư mục gốc ở tab 📁 Hồ sơ để chọn nhanh trong cây thư mục công trình.')); return; }
      const L = $('div', 'sb-dirl'); L.setAttribute('aria-label', 'Cây thư mục công trình');
      mergeTree(sc).forEach(([f, subs, st]) => {
        if (st === 'miss') return;
        const add = (path, txt, cls) => { const x = $('button', cls || '', txt); x.type = 'button'; x.title = base + '\\' + path;
          x.addEventListener('click', () => { inp.value = base + '\\' + path; L.querySelectorAll('.on').forEach(y => y.classList.remove('on')); x.classList.add('on'); }); L.append(x); };
        add(f, '📁 ' + f);
        subs.forEach(([c, cs]) => { if (cs !== 'miss') add(f + '\\' + c, '└ ' + c, 'c'); });
      });
      b.append(L);
      if (!sc) b.append($('p', 'sb-p', 'Chưa quét thư mục trên máy – cây đang là cây chuẩn. Vào tab 📁 Hồ sơ bấm 🔄 Quét lại để thấy đúng thư mục thật.'));
    }, body => { const v = body.querySelector('input').value.trim().replace(/[\\/]+$/, ''); if (v) r.dir = v; else delete r.dir; save(); render(true); toast(v ? '📁 Đã gắn thư mục' : 'Đã bỏ thư mục'); }, 'Lưu');
  }
  const dirCell = (r, S, x) => {
    const o = $('button', 'sb-dirb', r.dir ? '📂' : '📁'); o.type = 'button';
    o.title = r.dir ? 'Mở ' + r.dir : 'Chọn thư mục lưu hồ sơ trên máy'; o.setAttribute('aria-label', o.title);
    o.addEventListener('click', () => r.dir ? openPath(r.dir) : pickDir(r, S)); x.append(o);
    if (r.dir) { const e = $('button', 'sb-dirb ed', '✎'); e.type = 'button'; e.title = 'Đổi / bỏ thư mục'; e.setAttribute('aria-label', 'Đổi thư mục hồ sơ'); e.addEventListener('click', () => pickDir(r, S)); x.append(e); }
  };
  // ---------- 🧱 V2.2.43: DỰ TRÙ VẬT TƯ THEO TẦNG + KIỂM SOÁT ----------
  //   S.vtdt = { src, at, mats: [{ name, unit }], rows: [{ f: tầng, v: [số theo mats] }] } – nạp từ file "DỰ TRÙ VẬT TƯ THEO TẦNG"
  //   Thực tế theo tầng = phiếu XUẤT kho có "Cho tầng" (x.fl) · Đã nhập / Đã dùng = cộng Nhập / Xuất theo tên vật tư (đúng tên trong danh sách dự trù)
  const vtK = t => fold2(t).replace(/^tang\s+/, '').replace(/^ham\s+/, 'ham ');
  // V2.2.46: nạp kèm các sheet ĐỊNH MỨC + KL XÂY THEO TẦNG (bảng xem, giữ nguyên số trong file)
  function vtExtra(wb, main) {
    const out = [];
    wb.SheetNames.forEach(n => { if (n === main || !/dinh muc|kl xay|khoi luong/.test(fold2(n))) return;
      const a = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }), ne = r => (r || []).filter(c => String(c).trim() !== '').length;
      const hi = a.findIndex(r => ne(r) >= 4); if (hi < 0) return; const W = a[hi].length; let e = hi + 1; while (e < a.length && ne(a[e])) e++;
      const cut = r => r.slice(0, W).map(c => typeof c === 'number' ? Math.round(c * 1e6) / 1e6 : String(c).trim());
      out.push({ name: n, title: String((a[0] || [])[0] || n).trim(), note: hi > 1 ? String((a[1] || [])[0] || '').trim() : '', head: cut(a[hi]).map(x => String(x)), rows: a.slice(hi + 1, e).map(cut),
        foot: a.slice(e).filter(ne).map(r => r.filter(c => String(c).trim() !== '').map(c => typeof c === 'number' ? String(Math.round(c * 1000) / 1000).replace('.', ',') : String(c).trim()).join(' ')) }); });
    return out;
  }
  function vtParse(wb) {
    for (const n of wb.SheetNames) {
      const a = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' });
      const hi = a.findIndex(r => fold2(r[0]) === 'tang' && r.slice(1).filter(c => String(c).trim()).length >= 3); if (hi < 0) continue;
      const H = a[hi], cols = [], mats = [];
      H.forEach((h, i) => { if (!i) return; const s = String(h || '').trim(); if (!s) return; const L = s.split(/\n/).map(x => x.trim()).filter(Boolean); let unit = '', nm = L.join(' ');
        const m = nm.match(/\(([^()]*)\)\s*$/); if (m) { nm = nm.slice(0, m.index).trim(); unit = m[1].trim(); if (/\d/.test(unit) && !/^m[23]$/i.test(unit)) { nm += ' (' + unit + ')'; unit = /cây/i.test(nm) ? 'cây' : ''; } }
        cols.push(i); mats.push({ name: nm, unit }); });
      const rows = [];
      for (let r = hi + 1; r < a.length; r++) { const f = String(a[r][0] || '').trim(); if (!f) continue; if (/^(tổng|tối đa|chênh|ghi chú)/i.test(f)) break;
        const v = cols.map(c => { const x = a[r][c]; return typeof x === 'number' ? x : num(x); }); if (v.some(x => x)) rows.push({ f, v }); }
      if (rows.length && mats.length) return { sheet: n, mats, rows, extra: vtExtra(wb, n) };
    }
    throw new Error('Không thấy bảng dự trù (dòng tiêu đề bắt đầu bằng "Tầng" + các cột vật tư)');
  }
  async function vtImport(S) {
    const f = await new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx,.xlsm,.xls'; i.onchange = () => ok(i.files[0]); i.click(); });
    if (!f) return; toast('⏳ Đang đọc ' + f.name + '…');
    try {
      if (!window.XLSX) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'lib/xlsx/xlsx.full.min.js'; sc.onload = ok; sc.onerror = () => no(new Error('thiếu thư viện Excel')); document.head.append(sc); });
      const P = vtParse(XLSX.read(await f.arrayBuffer(), { type: 'array' }));
      if (!confirm('Nạp dự trù vật tư từ ' + f.name + ':\n' + P.rows.length + ' tầng × ' + P.mats.length + ' vật tư.' + (S.vtdt ? '\nBảng dự trù cũ (' + (S.vtdt.src || '') + ') sẽ được thay.' : '') + (P.extra.length ? '\nKèm: ' + P.extra.map(x => x.name).join(', ') + '.' : '') + '\n\nLink Google Sheet nhập kho + tồn kiểm kê giữ nguyên.')) return;
      S.vtdt = { src: f.name, at: Date.now(), mats: P.mats, rows: P.rows, extra: P.extra }; save(); render(true); toast('📥 Đã nạp dự trù ' + P.rows.length + ' tầng × ' + P.mats.length + ' vật tư');
    } catch (e) { dialog('⚠ Chưa nạp được file', b => b.append($('p', 'sb-p', String(e && e.message || e))), () => {}, 'Đóng'); }
  }
  const vtFmt = v => { v = +v || 0; return Math.abs(v) >= 100 ? Math.round(v).toLocaleString('vi-VN') : (Math.round(v * 10) / 10).toLocaleString('vi-VN'); };
  const vtPctXay = (S, re) => { const M = new Map(); (S.plan || []).forEach(p => { if ((re || /công tác xây/i).test(p.t || '') && p.g) M.set(vtK(p.g), Math.min(100, num(p.pct))); }); return f => { const k = vtK(f); if (M.has(k)) return M.get(k); const wd = (a, b) => (' ' + a + ' ').includes(' ' + b + ' '); for (const [pk, v] of M) if (k.length > 2 && pk.length > 2 && (wd(pk, k) || wd(k, pk))) return v; return null; }; };
  // V2.2.47: THỰC TẾ = SỐ NHẬP KHO lấy từ Google Sheet "VẬT TƯ NHẬP KHO CT" (link chia sẻ công khai → tải CSV)
  //   S.vtnk = { url, at, items: [{ k, name, unit, sec, q, last }] } · S.vtmap = { [k]: { m: tên vật tư dự trù | '', f: hệ số } } (sửa tay được)
  //   S.vtton = [{ id: tên vật tư dự trù (fold), q }] tồn kiểm kê (gõ tay, tuỳ) → Đã dùng = Đã về − Tồn
  const vtCsv = t => { const R = []; let r = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; } else if (ch === '"') q = true; else if (ch === ',') { r.push(c); c = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; r.push(c); R.push(r); r = []; c = ''; } else c += ch; } if (c || r.length) { r.push(c); R.push(r); } return R; };
  function vtNkParse(t) {
    const A = vtCsv(t), hi = A.findIndex(r => r.some(c => /vat tu nhan|vat tu/.test(fold2(c))) && r.some(c => /tong nhap/.test(fold2(c))));
    if (hi < 0) throw new Error('Không thấy bảng nhập kho (cần cột "Vật tư nhận" … "Tổng nhập kho")');
    const H = A[hi], cN = H.findIndex(c => /vat tu/.test(fold2(c))), cU = H.findIndex(c => /don vi|dvt/.test(fold2(c))), cT = H.findIndex(c => /tong nhap/.test(fold2(c)));
    const dc = H.map((c, i) => /^\s*\d{1,2}\/\d{1,2}\s*$/.test(c) ? i : -1).filter(i => i >= 0);
    const items = []; let sec = '';
    for (let i = hi + 1; i < A.length; i++) { const r = A[i], st = String(r[0] || '').trim(), nm = String(r[cN] || '').replace(/\s+/g, ' ').trim(), un = String(r[cU] || '').trim(); if (!nm || /^\d+$/.test(nm)) continue;
      if (st && !un) { sec = nm; continue; } if (!un) continue;
      const q = cT >= 0 && String(r[cT] || '').trim() ? num(r[cT]) : dc.reduce((a, j) => a + num(r[j]), 0); let last = ''; dc.forEach(j => { if (num(r[j])) last = H[j].trim(); });
      items.push({ k: fold2(sec) + '|' + fold2(nm), name: nm, unit: un, sec, q, last }); }
    return items;
  }
  const vtGuess = (it, mats) => { const n = fold2(it.name), sc = fold2(it.sec), u = fold2(it.unit), find = re => (mats.find(m => re.test(fold2(m.name))) || {}).name || '', cay = /cay/.test(u);
    const dk = (n.match(/^d\s?(\d{1,2})\b/) || [])[1], kgc = d => Math.round(0.00617 * d * d * 11.7 * 100) / 100;
    const fT = re => (mats.find(m => re.test(fold2(m.name)) && /tong/.test(fold2(m.name))) || {}).name || find(re);   // V2.2.51: có cột TỔNG thì nhập kho vào TỔNG
    if (/^xi mang/.test(n)) return { m: fT(/^xi mang/), f: /tan/.test(u) ? 1000 : 1 };
    if (/nep/.test(n)) return { m: find(/^nep/), f: 1 };
    if (/gach 6 lo/.test(n) && /de mi|90x135x100/.test(n)) return { m: '', f: 1 };   // V2.2.48: gạch đề mi không cộng vào gạch 6 lỗ lớn (số phải khớp Sheet)
    if (/gach 6 lo/.test(n) && /lon|90x135x200|95x135/.test(n)) return { m: find(/^gach 6 lo 9/), f: 1 };
    if (/gach 6 lo/.test(n) && /nho|75x105/.test(n)) return { m: find(/^gach 6 lo 7/), f: 1 };
    if (/gach the/.test(n) && /nho|50x80|175/.test(n) && find(/^gach the nho/)) return { m: find(/^gach the nho/), f: 1 };
    if (/gach (the|dac)/.test(n)) return { m: find(/^gach dac/), f: 1 };
    if (/^cat/.test(n)) return { m: fT(/^cat xay/), f: 1 };
    if (/^da 1x2/.test(n)) return { m: find(/^da 1x2/), f: 1 };
    if (/thep buoc/.test(n)) return { m: find(/^thep buoc/), f: 1 };
    if (dk && /thep/.test(sc)) return { m: find(+dk <= 10 ? /^thep ≤10|^thep <=10/ : /^thep >10 \(/), f: cay ? kgc(+dk) : 1 };
    if (/xop/.test(n)) return { m: find(/^xop/), f: /tam/.test(u) ? 0.72 : 1 };
    return { m: '', f: 1 }; };
  const vtMapOf = (S, it) => { const o = (S.vtmap || {})[it.k]; return o ? { m: o.m || '', f: o.f == null ? 1 : num(o.f) || 0 } : vtGuess(it, (S.vtdt && S.vtdt.mats) || []); };
  let vtBusy = 0;
  async function vtFetch(S, quiet) {
    const u = String((S.vtnk || {}).url || ''), id = (u.match(/\/d\/([\w-]{20,})/) || [])[1], gid = (u.match(/gid=(\d+)/) || [])[1] || '0';
    if (!id) { if (!quiet) toast('⚠ Link Google Sheet chưa đúng'); return; } if (vtBusy) return; vtBusy = 1; if (!quiet) toast('⏳ Đang lấy số nhập kho…');
    try { const r = await fetch('https://docs.google.com/spreadsheets/d/' + id + '/export?format=csv&gid=' + gid, { cache: 'no-store' }); if (!r.ok) throw new Error('Google trả lỗi ' + r.status + ' – kiểm tra link có chia sẻ "Bất kỳ ai có đường liên kết"');
      const items = vtNkParse(await r.text()); S.vtnk = { ...S.vtnk, at: Date.now(), items }; save(); render(true); if (!quiet) toast('✅ Đã lấy ' + items.length + ' dòng vật tư nhập kho'); }
    catch (e) { if (!quiet) dialog('⚠ Chưa lấy được số nhập kho', b => b.append($('p', 'sb-p', String(e && e.message || e))), () => {}, 'Đóng'); }
    finally { vtBusy = 0; }
  }
  function vtCalc(S) {
    const D = S.vtdt; if (!D || !Array.isArray(D.mats) || !D.rows) return null;
    const mk = D.mats.map(m => fold2(m.name)), inn = D.mats.map(() => 0), src = D.mats.map(() => []);
    ((S.vtnk || {}).items || []).forEach(it => { const M = vtMapOf(S, it), j = mk.indexOf(fold2(M.m)); if (j < 0 || !it.q) return; inn[j] += it.q * M.f; src[j].push(it); });
    { const jq = mk.findIndex(k => /quy doi cay d12/.test(k)), jk = mk.findIndex(k => /^thep >10 \(/.test(k)); if (jq >= 0 && jk >= 0 && !inn[jq] && inn[jk]) { inn[jq] = inn[jk] / 10.39; src[jq] = [{ name: 'Thép >10 đã về ' + vtFmt(inn[jk]) + ' kg ÷ 10,39 kg/cây', q: inn[jk], unit: 'kg', conv: 1 }]; } }   // V2.2.53: dòng cây D12 = thép >10 (kg) quy ra cây
    const T = new Map((S.vtton || []).map(x => [x.id, x])), ton = mk.map(k => T.has(k) ? num(T.get(k).q) : null), use = inn.map((v, j) => v - (ton[j] || 0));
    const pc = vtPctXay(S), pf = D.rows.map(r => pc(r.f)), pcn = vtPctXay(S, /cán nền/i), pfn = D.rows.map(r => pcn(r.f));
    const tot = D.mats.map((_, j) => D.rows.reduce((a, r) => a + (+r.v[j] || 0), 0)), now = D.mats.map((m, j) => { const P = /cán nền/i.test(m.name) ? pfn : pf; return D.rows.reduce((a, r, i) => a + (+r.v[j] || 0) * (P[i] || 0) / 100, 0); });
    // V2.2.51: cột "… TỔNG" trong file dự trù = dòng TỔNG (nhận nhập kho); các cột chi tiết ngay trước nó (cùng ĐVT, cùng tên đầu: Xi măng – xây / trát / cán nền…) = dòng con chỉ xem
    const kids = D.mats.map(() => null), par = D.mats.map(() => -1), w1 = k => k.split(/[\s,–-]+/)[0];
    D.mats.forEach((m, j) => { if (!/tổng/i.test(m.name)) return; const L = []; for (let i = j - 1; i >= 0 && par[i] < 0 && !kids[i] && !/tổng/i.test(D.mats[i].name) && D.mats[i].unit === m.unit && w1(mk[i]) === w1(mk[j]); i--) L.unshift(i); if (L.length) { kids[j] = L; L.forEach(i => par[i] = j); now[j] = L.reduce((a, i) => a + now[i], 0); } });
    return { D, mk, inn, ton, use, tot, now, pf, src, kids, par };
  }
  // V2.2.61: cần trong 7 ngày tới = dự trù tầng × (KH % tại d+7 − % thực tế) của công tác tương ứng (xây/trát, cán nền) · kho = tồn kiểm kê, chưa đếm thì ≈ Đã về − Định mức theo KL
  function vtNeed(S, d) {
    const C = vtCalc(S); if (!C) return []; const by = re => { const M = new Map(); (S.plan || []).forEach(p => { if (re.test(p.t || '') && p.g && p.s && p.e) M.set(vtK(p.g), p); }); return f => { const k = vtK(f); if (M.has(k)) return M.get(k); const wd = (a, b) => (' ' + a + ' ').includes(' ' + b + ' '); for (const [pk, v] of M) if (k.length > 2 && pk.length > 2 && (wd(pk, k) || wd(k, pk))) return v; return null; }; };
    const tx = by(/công tác xây/i), tn = by(/cán nền/i), d7 = addD(d, 7);
    const need = C.D.mats.map((m, j) => { const tk = /cán nền/i.test(m.name) ? tn : tx; return C.D.rows.reduce((a, r) => { const p = tk(r.f); if (!p) return a; const f = Math.max(0, planPct(p, d7) - Math.min(100, num(p.pct))) / 100; return a + (+r.v[j] || 0) * f; }, 0); });
    C.D.mats.forEach((m, j) => { if (C.kids[j]) need[j] = C.kids[j].reduce((a, i) => a + need[i], 0); });
    return C.D.mats.map((m, j) => { if (C.par[j] >= 0 || !need[j]) return null; const tonTay = C.ton[j] != null, kho = tonTay ? C.ton[j] : Math.max(0, C.inn[j] - C.now[j]); return { m, j, k: C.mk[j], need: need[j], kho, tonTay, thieu: need[j] - kho }; }).filter(Boolean).sort((a, b) => b.thieu / (b.need || 1) - a.thieu / (a.need || 1));
  }
  const vtOver = S => { const C = vtCalc(S); if (!C) return []; return C.D.mats.map((m, j) => ({ m, j, p: C.now[j] > 0 ? Math.round((C.use[j] / C.now[j] - 1) * 100) : 0 })).filter(x => C.use[x.j] && C.now[x.j] > 0 && x.p > 5); };
  function vtView(W, S) {
    const C = vtCalc(S), h = sec(W, '📊 Kiểm soát vật tư theo dự trù', C ? 'Nguồn dự trù: ' + (C.D.src || 'file dự trù') + ' · ' + C.D.rows.length + ' tầng × ' + C.D.mats.length + ' vật tư' : 'Nạp file DỰ TRÙ VẬT TƯ THEO TẦNG để so khối lượng');
    if (!RO && !WEB) { const b = $('button', 'sb-btn ghost sm', '📥 Nạp dự trù từ Excel'); b.type = 'button'; b.addEventListener('click', () => vtImport(S)); h.append(b); }
    if (!C) { W.append($('div', 'sb-note', 'Chưa có dự trù. Bấm 📥 Nạp dự trù từ Excel → chọn file dự trù vật tư theo tầng (sheet có dòng tiêu đề "Tầng | Gạch … | Xi măng …").')); return; }
    // nguồn số thực tế: Google Sheet nhập kho
    const N = S.vtnk || {}, bar = $('div', 'sb-vtsrc'), li = $('input', 'sb-in'); li.type = 'url'; li.value = N.url || ''; li.placeholder = 'Dán link Google Sheet "VẬT TƯ NHẬP KHO CT" (chia sẻ: bất kỳ ai có đường liên kết)'; li.setAttribute('aria-label', 'Link Google Sheet nhập kho');
    if (RO) li.readOnly = true; else li.addEventListener('change', () => { S.vtnk = { ...(S.vtnk || {}), url: li.value.trim(), at: 0 }; save(); vtFetch(S); });
    bar.append($('b', '', '📗 Số nhập kho (Google Sheet)'), li);
    if (!RO && N.url) { const rb = $('button', 'sb-btn sm', '↻ Lấy số mới'); rb.type = 'button'; rb.addEventListener('click', () => vtFetch(S)); bar.append(rb); }
    bar.append($('small', '', N.at ? 'cập nhật ' + new Date(N.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) + ' · ' + (N.items || []).length + ' dòng' : N.url ? 'chưa lấy được số' : 'chưa có link'));
    if (N.url) { const op = $('a', 'sb-btn ghost sm', '↗ Mở Sheet'); op.href = N.url; op.target = '_blank'; op.rel = 'noopener'; bar.append(op); }
    W.append(bar);
    if (!RO && N.url && (!N.at || Date.now() - N.at > 30 * 60e3)) setTimeout(() => vtFetch(S, true), 0);   // tự lấy lại khi số cũ hơn 30 phút
    // ① tổng theo vật tư
    const bx = $('div', 'sb-tw'), t = $('table', 'sb-t sb-vtk'), th = $('thead'), hr = $('tr');
    [['Vật tư', ''], ['ĐVT', ''], ['Dự trù cả CT', 'r'], ['Định mức theo KL đã xây', 'r'], ['Đã về (nhập kho)', 'r sb-vta'], ['Tồn kiểm kê', 'r'], ['Đã dùng', 'r sb-vta'], ['Chênh lệch', 'r'], ['Còn được đặt', 'r']].forEach(([l, c]) => hr.append($('th', c, l))); th.append(hr); t.append(th);
    const tb = $('tbody'); S.vtton = Array.isArray(S.vtton) ? S.vtton : [];
    C.D.mats.forEach((m, j) => { if (C.par[j] >= 0) return; const tr = $('tr'), dv = C.use[j] - C.now[j], p = C.now[j] > 0 ? Math.round(dv / C.now[j] * 100) : null, rem = C.tot[j] - C.inn[j];
      const ve = $('td', 'r sb-vta', C.inn[j] ? vtFmt(C.inn[j]) : '–'); if (C.src[j].length) { ve.title = C.src[j].map(it => it.name + ': ' + vtFmt(it.q) + ' ' + it.unit + (it.last ? ' (lần cuối ' + it.last + ')' : '')).join('\n');
        if (C.src[j].length > 1 || C.src[j].some(it => it.conv || vtMapOf(S, it).f !== 1)) C.src[j].forEach(it => { if (it.conv) { ve.append($('small', 'sb-vtsrcl', it.name)); return; } const f = vtMapOf(S, it).f, nm = (t0 => t0.length > 26 ? t0.slice(0, 24) + '…' : t0)(it.name.replace(/\s*\(.*?\)\s*/g, ' ').trim());
          ve.append($('small', 'sb-vtsrcl', nm + ': ' + vtFmt(it.q) + ' ' + it.unit + (f !== 1 ? ' = ' + vtFmt(it.q * f) + ' ' + (m.unit || '') : ''))); }); }   // V2.2.53: quy đổi ghi rõ ra đơn vị của dòng (vd 15 cây = 108 kg)   // V2.2.48: ghi rõ từng dòng Sheet cộng vào
      const tc = $('td', 'r'), ti = $('input', 'sb-in sb-vti' + (C.ton[j] != null ? ' on' : '')); ti.inputMode = 'decimal'; ti.value = C.ton[j] != null ? vtFmt(C.ton[j]) : ''; ti.setAttribute('aria-label', m.name + ' tồn kiểm kê'); if (!RO) ti.placeholder = 'đếm tồn';
      if (RO) ti.readOnly = true; else ti.addEventListener('change', () => { const id = C.mk[j], v = ti.value.trim(); let x = S.vtton.find(z => z.id === id); if (!v) { if (x) S.vtton.splice(S.vtton.indexOf(x), 1); } else { if (!x) { x = { id }; S.vtton.push(x); } x.q = num(v); x.d = today(); } save(); dirty = true; setTimeout(() => render(), 0); });
      if (C.ton[j] != null) { const z = S.vtton.find(x => x.id === C.mk[j]); if (z && z.d) ti.title = 'Kiểm kê ' + fd(z.d); } tc.append(ti);
      tr.append($('td', 'sb-vtn', m.name), $('td', '', m.unit), $('td', 'r', vtFmt(C.tot[j])), $('td', 'r b', vtFmt(C.now[j])), ve, tc, $('td', 'r sb-vta', C.use[j] ? vtFmt(C.use[j]) : '–'),
        $('td', 'r ' + (!C.use[j] ? '' : p != null && p > 5 ? 'bad' : p != null && p < -5 ? 'warn' : 'ok'), !C.use[j] ? '–' : (dv > 0 ? '+' : dv < 0 ? '−' : '') + vtFmt(Math.abs(dv)) + (p != null ? ' (' + (p > 0 ? '+' : '') + p + '%)' : '')),
        $('td', 'r ' + (rem < 0 ? 'bad' : ''), (rem < 0 ? '−' : '') + vtFmt(Math.abs(rem)))); tb.append(tr);
      if (C.kids[j]) { tr.classList.add('sb-vttot');
        C.kids[j].forEach(i => { const k = C.D.mats[i], r2 = $('tr', 'sb-vtsub'), nm = $('td', 'sb-vtn', '↳ ' + k.name); nm.append($('small', '', /cán nền/i.test(k.name) ? 'định mức theo % Cán nền' : 'định mức theo % Công tác xây trát'));
          r2.append(nm, $('td', '', k.unit), $('td', 'r', vtFmt(C.tot[i])), $('td', 'r', vtFmt(C.now[i])), $('td', 'sb-vta'), $('td'), $('td', 'sb-vta'), $('td'), $('td')); tb.append(r2); }); } });
    t.append(tb); bx.append(t); W.append(bx);
    W.append($('div', 'sb-note', 'Định mức theo KL đã xây = dự trù từng tầng × % Công tác xây thực tế (📅 Tiến độ) – xây tới đâu được dùng vật tư tới đó. Đã về = cộng cột "Tổng nhập kho" trên Google Sheet (đã quy đổi đơn vị – rê chuột xem chi tiết). Đã dùng = Đã về − Tồn kiểm kê (chưa đếm tồn thì coi như dùng hết). Chênh lệch > 5% → đỏ + 🚨 Cảnh báo; hụt > 5% → cam. Còn được đặt = Dự trù cả CT − Đã về. Dòng TỔNG (xi măng, cát…) nhận số nhập kho và tính chênh lệch; dòng con (xây, trát, cán nền) lấy từ file dự trù, chỉ hiện dự trù + định mức theo KL để theo dõi.'));
    // ghép tên vật tư trên Sheet ↔ vật tư dự trù (tự đoán, sửa được)
    if ((N.items || []).length) { const dt = $('details', 'sb-vtmap'), sm = $('summary', '', '🔗 Ghép tên vật tư trên Sheet với dự trù (' + N.items.filter(it => vtMapOf(S, it).m).length + '/' + N.items.length + ' dòng đã ghép)'); dt.append(sm);
      const t3 = $('table', 'sb-t sb-vtx'), h3 = $('tr'); ['Nhóm', 'Tên trên Sheet', 'ĐVT', 'Tổng nhập', '→ Tính vào vật tư dự trù', 'Hệ số', '= Quy đổi'].forEach((l, i) => h3.append($('th', i === 3 || i >= 5 ? 'r' : '', l))); const tH = $('thead'); tH.append(h3); t3.append(tH);
      const b3 = $('tbody'); N.items.forEach(it => { const M = vtMapOf(S, it), tr = $('tr', M.m ? '' : 'sb-vtoff'), sel = $('select', 'sb-in'); [['', '— không tính —'], ...C.D.mats.map(m => [m.name, m.name + (m.unit ? ' (' + m.unit + ')' : '')])].forEach(([v, l]) => { const o = $('option', '', l); o.value = v; sel.append(o); }); sel.value = M.m;
        const fi = $('input', 'sb-in r'); fi.inputMode = 'decimal'; fi.value = String(M.f).replace('.', ','); fi.style.width = '70px';
        const set = () => { S.vtmap = S.vtmap && typeof S.vtmap === 'object' ? S.vtmap : {}; S.vtmap[it.k] = { m: sel.value, f: num(fi.value) || 0 }; save(); render(true); };
        if (RO) { sel.disabled = true; fi.readOnly = true; } else { sel.addEventListener('change', set); fi.addEventListener('change', set); }
        const c5 = $('td'), c6 = $('td', 'r'); c5.append(sel); c6.append(fi);
        tr.append($('td', '', it.sec), $('td', 'sb-vtn', it.name), $('td', '', it.unit), $('td', 'r', vtFmt(it.q)), c5, c6, $('td', 'r b', M.m ? vtFmt(it.q * M.f) : '–')); b3.append(tr); });
      t3.append(b3); const w3 = $('div', 'sb-tw'); w3.append(t3); dt.append(w3, $('div', 'sb-note', 'Thép cây quy ra kg = 0,00617 × d² × 11,7 m (D10 ≈ 7,22 · D12 ≈ 10,39 kg/cây). Xốp tấm 1,2×0,6 = 0,72 m². Gạch 6 lỗ đề mi tính ½ viên lớn. Sửa hệ số / vật tư nếu khác.')); W.append(dt); }
    // ② dự trù theo tầng (chỉ xem)
    sec(W, '🏢 Dự trù vật tư theo tầng', 'Số dự trù từ file · cột tầng ghi % xây thực tế theo Tiến độ');
    const b2 = $('div', 'sb-tw'), t2 = $('table', 'sb-t sb-vtt'), th2 = $('thead'), h2 = $('tr');
    const cg = $('colgroup'); ['8%', ...C.D.mats.map(() => '')].forEach(w => { const c = $('col'); if (w) c.style.width = w; cg.append(c); }); t2.append(cg);
    h2.append($('th', '', 'Tầng')); C.D.mats.forEach(m => { const c = $('th', 'r', m.name); if (m.unit) c.append($('small', '', '(' + m.unit + ')')); h2.append(c); }); th2.append(h2); t2.append(th2);
    const tb2 = $('tbody');
    C.D.rows.forEach((r, i) => { const tr = $('tr'), fc = $('td', 'sb-vtn', r.f); if (C.pf[i] != null) fc.append($('small', '', 'xây ' + C.pf[i] + '%')); tr.append(fc);
      C.D.mats.forEach((m, j) => { const dt = +r.v[j] || 0; tr.append($('td', 'r', dt ? vtFmt(dt) : '–')); }); tb2.append(tr); });
    const ft = $('tr', 'sb-vtsum'); ft.append($('td', 'sb-vtn', 'TỔNG')); C.D.mats.forEach((m, j) => ft.append($('td', 'r', vtFmt(C.tot[j])))); tb2.append(ft);
    t2.append(tb2); b2.append(t2); W.append(b2);
    (C.D.extra || []).forEach(X => { sec(W, (/dinh muc/.test(fold2(X.name)) ? '📐 ' : '🧱 ') + X.title, X.note);
      const bx = $('div', 'sb-tw'), t = $('table', 'sb-t sb-vtx'), th = $('thead'), hr = $('tr'), pc = X.head.map(h => /%/.test(h) && !/\//.test(h));
      X.head.forEach((h, i) => hr.append($('th', i && X.rows.some(r => typeof r[i] === 'number') ? 'r' : '', h))); th.append(hr); t.append(th);
      const tb = $('tbody'); X.rows.forEach(r => { const sum = /^(tổng|kl hợp đồng|chênh)/i.test(String(r[0])), tr = $('tr', sum ? 'sb-vtsum' : '');
        r.forEach((v, i) => tr.append($('td', typeof v === 'number' ? 'r' : i === 0 ? 'sb-vtn' : '', typeof v === 'number' ? (pc[i] && Math.abs(v) <= 1 ? (Math.round(v * 1000) / 10).toLocaleString('vi-VN') + '%' : v === 0 ? '–' : Math.abs(v) >= 100 ? (Math.round(v * 100) / 100).toLocaleString('vi-VN') : (Math.round(v * 1000) / 1000).toLocaleString('vi-VN')) : v))); tb.append(tr); });
      t.append(tb); bx.append(t); W.append(bx); if (X.foot && X.foot.length) W.append($('div', 'sb-note', X.foot.join(' · '))); });
    if (!(C.D.extra || []).length && !RO && !WEB) W.append($('div', 'sb-note', 'Bảng Định mức và KL xây theo tầng: bấm 📥 Nạp dự trù từ Excel lần nữa (cùng file) để hiện thêm – số thực tế đã nhập giữ nguyên.'));
  }

  // V2.2.45: tab Vật tư chỉ còn kiểm soát theo dự trù (bỏ Nhu cầu & đề xuất, Nhập – xuất, Tồn kho – dữ liệu cũ vẫn giữ trong S.mats / S.stock)
  function mat(W, S) { vtView(W, S); }

  // 📋 V1.7.0: BẢNG KHỐI LƯỢNG – GIÁ TRỊ HỢP ĐỒNG – nạp từ file Excel phụ lục hợp đồng (bảng tổng hợp giá trị + bảng khối lượng chi tiết)
  const fold2 = t => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
  const nv = v => typeof v === 'number' ? v : num(v);
  const ROMAN = /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV)$/;
  function boqParse(wb) {
    const sheets = wb.SheetNames.map(n => ({ n, a: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }) }));
    // 1) bảng khối lượng chi tiết: dòng tiêu đề có "nội dung công việc" + "thành tiền"
    let det = null;
    for (const sh of sheets) { for (let r = 0; r < Math.min(sh.a.length, 40); r++) { const f = sh.a[r].map(fold2); if (f.some(x => /noi dung cong viec|noi dung/.test(x)) && f.some(x => /thanh tien/.test(x)) && f.some(x => /khoi luong/.test(x))) { det = { sh, r }; break; } } if (det) break; }
    if (!det) throw new Error('Không thấy bảng khối lượng (cần cột "Nội dung công việc", "Khối lượng", "Thành tiền")');
    const H = det.sh.a[det.r].map(fold2), H2 = (det.sh.a[det.r + 1] || []).map(fold2), col = re => H.findIndex(x => re.test(x));
    const c = { stt: col(/^stt|^tt$/), t: col(/noi dung/), pos: col(/vi tri/), req: col(/yeu cau/), unit: col(/don vi|dvt/), qty: col(/khoi luong/), amt: col(/thanh tien/), note: col(/ghi chu/) };
    const sub = re => H2.findIndex(x => re.test(x));
    c.pVT = sub(/vat tu|vat lieu/); c.pNC = sub(/nhan cong/); c.pQL = sub(/quan ly|cpql|loi nhuan/); c.pT = sub(/^tong/);
    if (c.pT < 0) c.pT = col(/don gia/);
    const items = [], groups = []; let g = null;
    for (let r = det.r + 1; r < det.sh.a.length; r++) {
      const row = det.sh.a[r], stt = String(row[c.stt] ?? '').trim(), t = String(row[c.t] ?? '').trim(), f0 = fold2(row[c.stt]) + ' ' + fold2(t);
      if (/cong truoc|tong cong|cong sau|thue vat/.test(f0)) break;
      if (!t) continue;
      if (ROMAN.test(stt)) { g = { k: stt, name: t, amt: nv(row[c.amt]) }; groups.push(g); continue; }
      if (!/^\d+([.,]\d+)*$/.test(stt) || !g) continue;
      const it = { id: uid(), grp: g.k, stt, t, pos: c.pos >= 0 ? String(row[c.pos] || '').trim() : '', req: c.req >= 0 ? String(row[c.req] || '').trim() : '', unit: c.unit >= 0 ? String(row[c.unit] || '').trim() : '',
        qty: nv(row[c.qty]), pVT: c.pVT >= 0 ? nv(row[c.pVT]) : 0, pNC: c.pNC >= 0 ? nv(row[c.pNC]) : 0, pQL: c.pQL >= 0 ? nv(row[c.pQL]) : 0, pT: c.pT >= 0 ? nv(row[c.pT]) : 0, amt: nv(row[c.amt]), note: c.note >= 0 ? String(row[c.note] || '').trim() : '' };
      if (!it.amt && it.qty && it.pT) it.amt = it.qty * it.pT;
      items.push(it);
    }
    groups.forEach(G => { if (!G.amt) G.amt = items.filter(i => i.grp === G.k).reduce((a, i) => a + i.amt, 0); });
    // 2) bảng tổng hợp giá trị (nếu có): hạng mục chung, cộng trước thuế, VAT, tổng sau thuế
    let pre = 0, vat = 0, vatPct = 0, total = 0; const chung = [];
    for (const sh of sheets) {
      const i0 = sh.a.findIndex(r => r.some(x => /bang tong hop gia tri/.test(fold2(x)))); if (i0 < 0) continue;
      let inA = false;
      for (let r = i0 + 1; r < sh.a.length; r++) { const row = sh.a[r], cells = row.map(x => String(x ?? '').trim()), f = row.map(fold2).join(' | '), val = row.map(nv).filter((v, j) => typeof row[j] === 'number' && v > 1000).pop() || 0;
        if (/cong truoc thue/.test(f)) pre = val; else if (/thue vat/.test(f)) { vat = val; vatPct = +((f.match(/vat\s*(\d+)/) || [])[1] || 0); } else if (/tong gia tri sau thue|sau thue/.test(f)) total = val;
        else { const k = cells.find(x => x) || '', nm = cells.filter(x => x && !/^\d+([.,]\d+)?$/.test(x))[1] || cells[2] || '';
          if (/^[A-Z]$/.test(k)) inA = /hang muc chung/.test(fold2(cells.join(' '))) ;
          else if (inA && /^\d+$/.test(k) && val) chung.push({ id: uid(), grp: 'A', stt: k, t: cells.filter(x => x && x !== k && !/^[\d.,]+$/.test(x))[0] || nm, pos: '', req: '', unit: 'Trọn gói', qty: 1, pVT: 0, pNC: 0, pQL: 0, pT: val, amt: val, note: cells.filter(x => x && x !== k && !/^[\d.,]+$/.test(x))[1] || '' }); }
      }
      break;
    }
    if (chung.length) { groups.unshift({ k: 'A', name: 'HẠNG MỤC CHUNG', amt: chung.reduce((a, i) => a + i.amt, 0) }); items.unshift(...chung); }
    const sum = groups.reduce((a, G) => a + G.amt, 0);
    if (!pre) pre = sum; if (!total) total = pre + vat;
    if (!items.length) throw new Error('Đọc được tiêu đề nhưng không thấy dòng công việc nào');
    // 3) V1.7.1: sheet diễn giải khối lượng (BOQ kiến trúc): khối lượng THEO TẦNG của từng công việc → ghép vào việc trong HĐ (cùng ĐVT + cùng khối lượng)
    for (const sh of sheets) {
      if (sh === det.sh) continue;
      const hr = sh.a.findIndex(r => r.map(fold2).some(x => /danh muc cong tac/.test(x)) && r.map(fold2).some(x => /khoi luong toan bo/.test(x))); if (hr < 0) continue;
      const H3 = sh.a[hr].map(fold2), H4 = (sh.a[hr + 1] || []).map(fold2), ci = re => { const i = H3.findIndex(x => re.test(x)); return i; };
      const cA = 0, cB = ci(/danh muc/), cC = ci(/don vi/), cI = ci(/mot bo phan/), cJ = ci(/toan bo/);
      const dets = []; let cur = null, fl = null;
      for (let r = hr + 2; r < sh.a.length; r++) {
        const row = sh.a[r], a = String(row[cA] ?? '').trim(), b = String(row[cB] ?? '').trim(), u = String(row[cC] ?? '').trim();
        const nums = row.slice(cC + 1, cJ + 1).filter(x => typeof x === 'number' && x !== 0);   // dòng tên tầng đôi khi có số 0
        if (/^\d+$/.test(a) && b && typeof row[cJ] === 'number') { cur = { t: b, unit: u, q: row[cJ], fl: [] }; dets.push(cur); fl = null; continue; }
        if (!a && b && /^phan\b|^phần/i.test(fold2(b)) && !nums.length) { cur = null; continue; }
        if (!a && u && typeof row[cJ] === 'number') { cur = null; continue; }   // việc phụ không đánh số → không gộp nhầm
        if (!cur) continue;
        if (!a && b && !u && !nums.length) { fl = { n: b, q: 0 }; cur.fl.push(fl); continue; }
        if (typeof row[cI] === 'number') { if (!fl) { fl = { n: 'Chung', q: 0 }; cur.fl.push(fl); } fl.q += row[cI]; }
      }
      const uf = x => fold2(x).replace(/\s/g, '');
      items.forEach(it => { if (!it.qty) return; const d = dets.find(d => uf(d.unit) === uf(it.unit) && Math.abs(d.q - it.qty) <= Math.max(0.01, it.qty * 0.002) && d.fl.length > 1);
        if (d) it.fl = d.fl.filter(f => Math.abs(f.q) > 1e-9).map(f => ({ n: f.n, q: Math.round(f.q * 1000) / 1000 })); });
      break;
    }
    return { groups, items, pre, vat, vatPct, total };
  }
  async function boqImport(S) {
    if (WEB || RO) return toast('Nạp file Excel trên máy tính (HaoHao trong Chrome)');
    const f = await new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.xlsx,.xlsm,.xls'; i.onchange = () => ok(i.files[0]); i.click(); });
    if (!f) return;
    toast('⏳ Đang đọc ' + f.name + '…');
    try {
      if (!window.XLSX) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'lib/xlsx/xlsx.full.min.js'; sc.onload = ok; sc.onerror = () => no(new Error('thiếu thư viện Excel')); document.head.append(sc); });
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }), B = boqParse(wb);
      const old = (S.boq && S.boq.items) || []; B.items.forEach(it => { const o = old.find(x => x.grp === it.grp && x.stt === it.stt && x.t === it.t); if (o) { if (o.done != null) it.done = o.done; if (o.fd) it.fd = o.fd; if (o.mn) it.mn = o.mn; if (o.why) it.why = o.why; } });   // nạp lại: giữ khối lượng thực hiện
      S.boq = { ...B, src: f.name, at: Date.now() };
      const dm = dmvtParse(wb); if (dm.length) { const old2 = S.dmvt || []; dm.forEach(x => { const o = old2.find(z => z.t === x.t && z.grp === x.grp); if (o) { x.id = o.id; if (o.sub) x.sub = o.sub; } }); S.dmvt = dm; }   // V1.7.3: danh mục vật tư duyệt
      // ngân sách theo nhóm hạng mục: cập nhật dòng đã nạp lần trước (giữ liên kết với các khoản chi), thêm nhóm mới
      B.groups.forEach(G => { const nm = G.k + '. ' + G.name.charAt(0) + G.name.slice(1).toLowerCase(); let b = S.budget.find(x => x.boqK === G.k);
        if (b) { b.name = nm; b.est = Math.round(G.amt); } else S.budget.push({ id: uid(), name: nm, est: Math.round(G.amt), boqK: G.k }); });
      S.budget = S.budget.filter(b => !b.boqK || B.groups.some(G => G.k === b.boqK) || S.costs.some(c => c.cat === b.id));
      S.value = Math.round(B.total); S.valuePre = Math.round(B.pre);
      save(); render(true); toast('📥 Đã nạp ' + B.items.length + ' công việc · ' + B.groups.length + ' nhóm · tổng ' + short(B.total) + (S.dmvt.length ? ' · ' + S.dmvt.length + ' vật tư duyệt' : ''));
    } catch (e) { dialog('⚠ Chưa nạp được file', b => b.append($('p', 'sb-p', String(e && e.message || e))), () => {}, 'Đóng'); }
  }
  const boqOpen = new Set(), boqFl = new Set();
  let boqHide = false; try { boqHide = localStorage.getItem('hhBoqHide') === '1'; } catch {}   // V1.7.2: chế độ ẩn đơn giá / thành tiền (nhớ theo máy)
  const itDone = it => it.fd && Object.keys(it.fd).length ? Object.values(it.fd).reduce((a, v) => a + (+v || 0), 0) : (+it.done || 0);
  const itVal = it => Math.min(itDone(it), it.qty || itDone(it)) * (it.pT || (it.qty ? it.amt / it.qty : 0));
  const boqOver = it => it.qty > 0 && itDone(it) - it.qty > Math.max(1e-6, it.qty * 1e-9);
  const boqDoneVal = B => B ? B.items.reduce((a, it) => a + itVal(it), 0) : 0;
  function boqNote(i, ov, q) {   // V1.7.7: ghi chú hợp đồng (khóa) + ghi chú tay + lý do vượt khối lượng
    const c = $('td', 'sb-boqp sb-boqnc'); if (i.note) c.append($('div', 'sb-boqn0', i.note));
    const tx = (k, cls, ph, lb) => { const el = $('textarea', 'sb-in ' + cls); el.rows = 1; el.value = i[k] || ''; el.placeholder = ph; el.setAttribute('aria-label', lb); el.title = lb;
      if (RO) el.readOnly = true; else el.addEventListener('change', () => { const v = el.value.trim(); if (v) i[k] = v; else delete i[k]; save(); render(true); });
      el.addEventListener('input', () => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }); setTimeout(() => { if (el.value) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }); return el; };
    if (!RO || i.mn) c.append(tx('mn', 'sb-boqmn', '✎ ghi chú thêm', 'Ghi chú thêm: ' + i.t.slice(0, 40)));
    if (ov) { const d = itDone(i) - i.qty; c.append($('div', 'sb-boqovt', '⚠ Vượt ' + q(d) + ' ' + (i.unit || '') + ' (+' + (d / i.qty * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%)'));
      c.append(tx('why', 'sb-boqwhy', 'Lý do vượt khối lượng (bắt buộc)…', 'Lý do vượt khối lượng: ' + i.t.slice(0, 40))); }
    return c;
  }
  function boqView(W, S) {
    const B = S.boq, h = sec(W, '📋 Khối lượng – giá trị hợp đồng'); h.classList.add('sb-sechf');
    if (B) { const hb = $('button', 'sb-btn ghost sm' + (boqHide ? ' on' : ''), boqHide ? '👁 Hiện đơn giá, thành tiền' : '🙈 Ẩn đơn giá, thành tiền'); hb.type = 'button'; hb.setAttribute('aria-pressed', String(boqHide));
      hb.addEventListener('click', () => { boqHide = !boqHide; try { localStorage.setItem('hhBoqHide', boqHide ? '1' : '0'); } catch {} render(true); }); h.append(hb); }
    if (!RO) { const im = $('button', 'sb-btn sm', B ? '📥 Nạp lại file Excel' : '📥 Nạp file Excel hợp đồng'); im.type = 'button'; im.title = 'Chọn file phụ lục hợp đồng (.xlsx) có bảng khối lượng – giá trị'; im.addEventListener('click', () => boqImport(S)); h.append(im); }
    if (!B) { W.append($('div', 'sb-note', 'Chưa có bảng khối lượng. Bấm "📥 Nạp file Excel hợp đồng" và chọn file phụ lục (vd PLHD … .xlsx) – HaoHao tự đọc bảng tổng hợp giá trị và bảng khối lượng chi tiết.')); return; }
    W.append($('div', 'sb-note', 'Nạp từ ' + (B.src || 'file Excel') + ' lúc ' + new Date(B.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) + ' · bấm dòng nhóm để mở / thu gọn · ▸ cạnh STT: khối lượng theo tầng – tích ✓ tầng xong · rê chuột vào nội dung xem yêu cầu kỹ thuật · ✎ ghi chú thêm dưới ghi chú hợp đồng'));
    { const OV = B.items.filter(boqOver), nw = OV.filter(i => !(i.why || '').trim()).length;   // V1.7.7: cảnh báo vượt khối lượng hợp đồng
      if (OV.length) W.append($('div', 'sb-boqwarn' + (nw ? '' : ' ok'), '⚠ ' + OV.length + ' mục vượt khối lượng hợp đồng' + (nw ? ' · ' + nw + ' mục chưa ghi lý do' : ' · đã ghi đủ lý do'))); }
    const q = v => v ? (+v).toLocaleString('vi-VN', { maximumFractionDigits: 3 }) : '', m = v => v ? money(v) : '';
    const hp = boqHide, box = $('div', 'sb-tw'), t = $('table', 'sb-t sb-boq' + (hp ? ' nop' : '')), th = $('thead'), r0 = $('tr'), r1 = $('tr');
    [['STT', 2], ['Nội dung công việc', 2], ['Vị trí', 2], ['ĐVT', 2], ['Khối lượng', 2]].forEach(([l, rs]) => { const c = $('th', '', l); c.rowSpan = rs; r0.append(c); });
    const dg = $('th', 'c pz', 'Đơn giá (VNĐ)'); dg.colSpan = 4; r0.append(dg); [['Thành tiền (VNĐ)', 2]].forEach(([l, rs]) => { const c = $('th', 'pz', l); c.rowSpan = rs; r0.append(c); });
    const th2 = $('th', 'c sb-boqd', 'Thực hiện'); th2.colSpan = hp ? 2 : 3; r0.append(th2); { const c = $('th', '', 'Ghi chú'); c.rowSpan = 2; r0.append(c); }
    ['Vật tư', 'NC + MTC', 'QL + LN', 'Tổng'].forEach(l => r1.append($('th', 'r pz', l))); [['Khối lượng', ''], ['Giá trị (VNĐ)', ' pz'], ['%', '']].forEach(([l, z]) => r1.append($('th', 'r sb-boqd' + z, l))); th.append(r0, r1); t.append(th);
    const pc = (a, b) => b ? Math.round(a / b * 1000) / 10 : 0, pcs = v => (v ? v.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) : '0') + '%';
    const qin = (val, set, lb) => { const el = $('input', 'sb-in sb-boqin'); el.inputMode = 'decimal'; el.value = val ? (+val).toLocaleString('vi-VN', { maximumFractionDigits: 3 }) : ''; el.placeholder = '–'; el.setAttribute('aria-label', lb); if (RO) el.readOnly = true; else el.addEventListener('change', () => { set(el.value.trim() === '' ? null : num(el.value)); save(); render(true); }); return el; };
    const tb = $('tbody');
    B.groups.forEach(G => { const open = !boqOpen.has(G.k), L = B.items.filter(i => i.grp === G.k);
      const gr = $('tr', 'sb-boqg'); gr.tabIndex = 0; gr.title = open ? 'Bấm để thu gọn' : 'Bấm để mở';
      const tg = () => { if (open) boqOpen.add(G.k); else boqOpen.delete(G.k); render(true); }; gr.addEventListener('click', tg); gr.addEventListener('keydown', e => { if (e.key === 'Enter') tg(); });
      const gv = L.reduce((a, i) => a + itVal(i), 0);
      const c1 = $('td', 'n', G.k), c2 = $('td', '', (open ? '▾ ' : '▸ ') + G.name + ' (' + L.length + ')'); c2.colSpan = hp ? 4 : 8; gr.append(c1, c2, $('td', 'r pz', money(G.amt)), $('td', 'sb-boqd'), $('td', 'r sb-boqd pz', gv ? money(gv) : ''), $('td', 'r sb-boqd', pcs(pc(gv, G.amt))), $('td')); tb.append(gr);
      if (open) L.forEach(i => { const ov = boqOver(i), r = $('tr', ov ? ((i.why || '').trim() ? 'sb-boqov2' : 'sb-boqov') : ''), tc = $('td', 'sb-boqt', i.t); if (i.req) tc.title = i.req;
        const st = $('td', 'n'); st.append(i.stt);
        if (i.fl && i.fl.length) { const fk = G.k + ':' + i.stt + ':' + i.t.slice(0, 20), fo = boqFl.has(fk), fb = $('button', 'sb-boqfb', fo ? '▾' : '▸'); fb.type = 'button'; fb.title = (fo ? 'Thu gọn' : 'Xem') + ' khối lượng theo tầng (' + i.fl.length + ')'; fb.setAttribute('aria-label', fb.title);
          fb.addEventListener('click', e => { e.stopPropagation(); if (fo) boqFl.delete(fk); else boqFl.add(fk); render(true); }); st.prepend(fb); i._fo = fo; }
        const dv = itVal(i), dc = $('td', 'r sb-boqd' + (ov ? ' bad' : '')); dc.append(qin(itDone(i), v => { i.done = v; delete i.fd; }, 'Khối lượng thực hiện: ' + i.t.slice(0, 40)));
        r.append(st, tc, $('td', 'sb-boqp', i.pos), $('td', 'c', i.unit), $('td', 'r', q(i.qty)), $('td', 'r pz', m(i.pVT)), $('td', 'r pz', m(i.pNC)), $('td', 'r pz', m(i.pQL)), $('td', 'r pz', m(i.pT)), $('td', 'r b pz', money(i.amt)),
          dc, $('td', 'r sb-boqd pz', dv ? money(dv) : ''), $('td', 'r sb-boqd' + (ov ? ' bad' : pc(itDone(i), i.qty) >= 100 ? ' ok' : ''), i.qty ? pcs(pc(itDone(i), i.qty)) : ''), boqNote(i, ov, q)); tb.append(r);
        if (i._fo) i.fl.forEach((f, k) => { const fr = $('tr', 'sb-boqfl'), fd = i.fd || {}, cur = fd[k], ok = cur != null && Math.abs(cur - f.q) < 1e-6;
          const ck = $('input'); ck.type = 'checkbox'; ck.checked = ok; ck.title = 'Tích = tầng này làm xong (tính đủ khối lượng tầng)'; ck.setAttribute('aria-label', 'Xong ' + f.n); if (RO) ck.disabled = true;
          ck.addEventListener('change', () => { i.fd = { ...(i.fd || {}) }; if (!i.fd || (!Object.keys(i.fd).length && i.done)) i.fd = {}; if (ck.checked) i.fd[k] = f.q; else delete i.fd[k]; delete i.done; save(); render(true); });
          const nmc = $('td', 'sb-boqfn'); nmc.append(ck, ' ' + f.n); nmc.colSpan = 3;
          const dcell = $('td', 'r sb-boqd'); dcell.append(qin(cur, v => { i.fd = { ...(i.fd || {}) }; if (v == null) delete i.fd[k]; else i.fd[k] = v; delete i.done; }, 'Khối lượng thực hiện ' + f.n));
          const fov = cur != null && f.q > 0 && cur - f.q > 1e-6, e1 = $('td', 'pz'); e1.colSpan = 5; fr.append($('td'), nmc, $('td', 'r', q(f.q)), e1, dcell, $('td', 'r sb-boqd pz', cur ? money(Math.min(cur, f.q) * (i.pT || 0)) : ''), $('td', 'r sb-boqd' + (fov ? ' bad' : ''), pcs(pc(cur || 0, f.q))), $('td', 'sb-boqp', fov ? '⚠ Vượt ' + q(cur - f.q) + ' ' + (i.unit || '') + ' so với KL tầng' : '')); if (fov) { dcell.classList.add('bad'); fr.classList.add('sb-boqov'); } tb.append(fr); }); }); });
    const dvAll = boqDoneVal(B);
    const foot = (l, v, cls, dvv) => { const r = $('tr', 'sb-boqf ' + (cls || '')), a = $('td', '', l); a.colSpan = hp ? 5 : 9; r.append(a, $('td', 'r pz', money(v)), $('td', 'sb-boqd'), $('td', 'r sb-boqd pz', dvv != null ? money(dvv) : ''), $('td', 'r sb-boqd', dvv != null ? pcs(pc(dvv, v)) : ''), $('td')); tb.append(r); };
    foot(hp ? 'TỔNG HỢP ĐỒNG (theo giá trị)' : 'CỘNG TRƯỚC THUẾ', B.pre, '', dvAll); if (B.vat && !hp) foot('THUẾ VAT' + (B.vatPct ? ' ' + B.vatPct + '%' : ''), B.vat, '', B.vatPct ? dvAll * B.vatPct / 100 : null); if (!hp) foot('TỔNG GIÁ TRỊ SAU THUẾ', B.total, 'tot', B.vatPct ? dvAll * (1 + B.vatPct / 100) : null);
    t.append(tb); box.append(t); W.append(box);
  }
  // ℹ️ V1.7.3: tab THÔNG TIN – danh mục vật tư duyệt theo hợp đồng + hồ sơ tạm ứng / thanh toán / quyết toán theo hợp đồng
  function dmvtParse(wb) {
    for (const n of wb.SheetNames) {
      const a = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' });
      const hr = a.findIndex(r => r.map(fold2).some(x => /chung loai vat tu/.test(x))); if (hr < 0) continue;
      const H = a[hr].map(fold2), cT = H.findIndex(x => /chung loai/.test(x)), cS = H.findIndex(x => /tieu chuan/.test(x)), cC = H.findIndex(x => /chu dau tu/.test(x)), cN = H.findIndex(x => /nha thau/.test(x));
      const out = []; let g = null;
      for (let r = hr + 1; r < a.length; r++) {
        const row = a[r], no = String(row[0] ?? '').trim(), t = String(row[cT] ?? '').trim(), rest = row.slice(cT + 1).some(v => String(v ?? '').trim());
        if (/^\d+$/.test(no) && t && !rest) { g = { k: no, name: t }; continue; }
        if (!t || /^ma hieu/.test(fold2(t))) continue;
        const v = i => i >= 0 ? String(row[i] ?? '').trim() : '';
        out.push({ id: uid(), grp: g ? g.k : '', grpName: g ? g.name : '', t, std: v(cS), cdt: { code: v(cC), brand: v(cC + 1), origin: v(cC + 2) }, nt: { code: v(cN), brand: v(cN + 1), origin: v(cN + 2) } });
      }
      if (out.length) return out;
    }
    return [];
  }
  const PAY0 = {   // mặc định theo HĐ 0711/PLR-TT-ACON (Điều 9) – sửa được ở ⚙️
    cond: 'Tạm ứng: tối đa 20% giá trị HĐ trước thuế, chia 02 đợt × 10% (3.586.760.000đ/đợt)\n– Đợt 1: sau khi HĐ có hiệu lực\n– Đợt 2: sau 45 ngày kể từ khi nhận tạm ứng đợt 1\n– Thu hồi: trừ dần qua các lần thanh toán, hết khi thanh toán đạt 80% giá HĐ\nThanh toán hàng tháng:\n– Lập hồ sơ: ngày 17–24 hàng tháng\n– Giá trị: đến 90% giá trị khối lượng nghiệm thu trong kỳ (trừ tạm ứng, các khoản đã thanh toán, khấu trừ khác)\n– Thời hạn: 07 ngày làm việc sau khi Bên A nhận đủ 04 bộ hồ sơ hợp lệ\n– Chưa có kết quả nén R28 (bê tông, vữa xây trát): kỳ đó chỉ đề xuất đến 70% giá trị hạng mục\nQuyết toán:\n– Nộp hồ sơ: chậm nhất 60 ngày sau nghiệm thu hoàn thành\n– Bên A trả lời: trong 20 ngày làm việc\n– Thanh toán: đến 97,5% giá trị quyết toán trong 15 ngày làm việc sau thanh lý + hoá đơn VAT\n– Bảo hành: 2,5% theo chứng thư bảo lãnh bảo hành',
    tpl: {
      tu: ['Giấy đề nghị tạm ứng có xác nhận của Bên B (03 bản gốc)', 'Bản gốc thư bảo lãnh hoàn trả tạm ứng (điều 5.2 HĐ)'],
      tt: ['Công văn đề nghị thanh toán có xác nhận của Bên B', 'Biên bản nghiệm thu khối lượng, công việc + hồ sơ chất lượng vật tư, vật liệu, pháp lý của kỳ (chưa có R28 → 70%)', 'Sơ họa hoàn công có xác nhận của TVGS', 'Nhật ký thi công có xác nhận của TVGS (bản sao đóng dấu giáp lai)', 'Biên bản rà soát tiến độ có xác nhận các bên', 'Hồ sơ khối lượng, giá trị kỳ thanh toán được Bên A phê duyệt', 'Hóa đơn GTGT tương ứng giá trị hoàn thành kỳ thanh toán', 'File scan toàn bộ hồ sơ thanh toán'],
      qt: ['Công văn đề nghị quyết toán có xác nhận của Bên B', 'Biên bản nghiệm thu hoàn thành hạng mục / công trình đưa vào sử dụng', 'Chứng nhận hoàn thành toàn bộ công việc thuộc hợp đồng', 'Biên bản nghiệm thu hoàn thành gói thầu', 'Hồ sơ phê duyệt khối lượng, đơn giá công việc phát sinh (nếu có)', 'Hồ sơ nghiệm thu khối lượng hoàn thành được TVGS, TVQLDA xác nhận', 'Bảng tính giá trị quyết toán hợp đồng', 'Hồ sơ hoàn công, nhật ký thi công được các bên xác nhận', 'Hóa đơn GTGT giá trị hoàn thành còn lại kỳ quyết toán', 'Bản gốc chứng thư bảo lãnh bảo hành (điều 10.3 HĐ)', 'Biên bản thanh lý hợp đồng', 'File scan toàn bộ hồ sơ quyết toán']
    }, copies: { tu: '03 bản gốc', tt: '04 bộ', qt: '04 bộ' }
  };
  const PAYC_OLD = 'Tạm ứng tối đa 20% giá trị HĐ trước thuế, chia 02 đợt × 10% (3.586.760.000đ/đợt): đợt 1 sau khi HĐ có hiệu lực, đợt 2 sau 45 ngày kể từ đợt 1 – thu hồi dần, hết khi thanh toán đạt 80% giá HĐ.\nThanh toán: ngày 17–24 hàng tháng lập hồ sơ thanh toán khối lượng hoàn thành được nghiệm thu trong kỳ → Bên A thanh toán đến 90% giá trị nghiệm thu trong kỳ (trừ tạm ứng, các khoản đã thanh toán, khấu trừ khác) trong 07 ngày làm việc sau khi nhận đủ 04 bộ hồ sơ hợp lệ.\nBê tông, vữa xây trát chưa có kết quả nén R28: kỳ đó chỉ đề xuất thanh toán đến 70% giá trị khối lượng hạng mục.\nQuyết toán: nộp hồ sơ chậm nhất 60 ngày sau nghiệm thu hoàn thành; Bên A trả lời trong 20 ngày làm việc; thanh toán đến 97,5% giá trị quyết toán trong 15 ngày làm việc sau thanh lý + hoá đơn (2,5% bảo hành theo chứng thư bảo lãnh).';   // V1.7.4: chữ điều kiện cũ (1 đoạn) → tự đổi sang bản liệt kê từng dòng
  const PAYK = [['tu', '💵 Tạm ứng', 'Tạm ứng đợt '], ['tt', '💳 Thanh toán hàng tháng', 'Thanh toán đợt '], ['qt', '📦 Quyết toán', 'Quyết toán']];
  const payOf = S => { if (!S.pay) S.pay = JSON.parse(JSON.stringify({ ...PAY0, runs: [] })); return S.pay; };
  function info(W, S) {
    // 1) vật tư duyệt
    const h = sec(W, '🧱 Danh mục vật tư duyệt theo hợp đồng'); h.classList.add('sb-sechf');
    if (!RO && !WEB) { const im = $('button', 'sb-btn ghost sm', S.dmvt.length ? '📥 Nạp lại từ file Excel HĐ' : '📥 Nạp từ file Excel HĐ'); im.type = 'button'; im.title = 'Chọn file phụ lục hợp đồng (.xlsx) có sheet Danh mục vật tư'; im.addEventListener('click', () => boqImport(S)); h.append(im); }
    if (!S.dmvt.length) W.append($('div', 'sb-note', 'Chưa có danh mục vật tư. Bấm "📥 Nạp từ file Excel HĐ" (cùng file phụ lục đã nạp ở tab Chi phí) – HaoHao đọc sheet "Danh mục vật tư xây dựng".'));
    else {
      const box = $('div', 'sb-tw'), t = $('table', 'sb-t sb-boq sb-dmvt'), th = $('thead'), r0 = $('tr'), r1 = $('tr');
      [['STT'], ['Chủng loại vật tư'], ['Tiêu chuẩn – quy chuẩn']].forEach(([l]) => { const c = $('th', '', l); c.rowSpan = 2; r0.append(c); });
      [['Đề xuất chủ đầu tư', ''], ['Đề xuất nhà thầu', ' sb-boqd']].forEach(([l, z]) => { const c = $('th', 'c' + z, l); c.colSpan = 3; r0.append(c); });
      { const c = $('th', '', 'Trình duyệt (MAA)'); c.rowSpan = 2; r0.append(c); }
      ['Mã hiệu – quy cách', 'Nhãn mác', 'Xuất xứ'].forEach(l => r1.append($('th', '', l))); ['Mã hiệu – quy cách', 'Nhãn mác', 'Xuất xứ'].forEach(l => r1.append($('th', 'sb-boqd', l)));
      th.append(r0, r1); t.append(th); const tb = $('tbody'); let lastG = null, n = 0;
      S.dmvt.forEach(x => {
        if (x.grp !== lastG) { lastG = x.grp; n = 0; const gr = $('tr', 'sb-boqg'), a = $('td', 'n', x.grp), b = $('td', '', x.grpName); b.colSpan = 9; gr.append(a, b); tb.append(gr); }
        n++; const sub = x.sub && S.subs.find(z => z.id === x.sub), r = $('tr', sub && (sub.st === 'A' || sub.st === 'B') ? 'okrow' : ''), tc = $('td');   // V2.0.4: vật tư đã duyệt → dòng xanh
        if (sub) { const b = $('span', 'sb-st ' + (sub.st === 'A' || sub.st === 'B' ? 'ok' : sub.st === 'C' ? 'bad' : ''), lbl(SST, sub.st)); tc.append(b, $('div', 'sb-scode', subCode(S, sub))); tc.title = 'Xem ở tab QA/QC Shop – nhóm 3 MAA'; }
        else if (!RO) { const b = $('button', 'sb-btn ghost sm', '＋ Tạo hồ sơ MAA'); b.type = 'button'; b.title = 'Tạo dòng trình duyệt vật liệu trong tab QA/QC Shop';
          b.addEventListener('click', () => { const z = { id: uid(), grp: 'MAA', no: subNext(S, 'MAA'), rev: 0, t: x.t + (x.nt.brand ? ' – ' + x.nt.brand : ''), d: today(), st: 'tk', hc: '', who: data.lastWho || '', dl: '', note: x.nt.code || '', hist: [{ r: 0, d: today() }] }; S.subs.push(z); x.sub = z.id; save(); render(true); toast('＋ Đã tạo hồ sơ ' + subCode(S, z)); }); tc.append(b); }
        r.append($('td', 'n', x.grp + '.' + n), $('td', 'sb-boqt', x.t), $('td', 'sb-boqp', x.std), $('td', '', x.cdt.code), $('td', '', x.cdt.brand), $('td', '', x.cdt.origin), $('td', 'sb-boqd', x.nt.code), $('td', 'sb-boqd', x.nt.brand), $('td', 'sb-boqd', x.nt.origin), tc); tb.append(r);
      });
      t.append(tb); box.append(t); W.append(box);
    }
    // 2) hồ sơ tạm ứng / thanh toán / quyết toán – không chia sẻ cho người ngoài (V1.7.5)
    if (GL()) return;
    const P = S.pay || { ...PAY0, runs: [] }, h2 = sec(W, '💳 Hồ sơ tạm ứng – thanh toán – quyết toán theo hợp đồng'); h2.classList.add('sb-sechf');
    if (!RO && !GL()) { const ed = $('button', 'sb-btn ghost sm', '⚙️ Sửa danh mục hồ sơ'); ed.type = 'button'; ed.addEventListener('click', () => payTplDlg(S)); h2.append(ed); }
    const cd = $('div', 'sb-card wide sb-paycond'); cd.append($('h3', '', '📌 Điều kiện thanh toán (Điều 9 HĐ)'));
    if (S.pay && S.pay.cond === PAYC_OLD) S.pay.cond = PAY0.cond;
    // V1.7.4: chỉ xem (sửa ở ⚙️) – liệt kê từng dòng, nhãn trước dấu ":" in đậm; dòng bắt đầu bằng "–" là ý con
    const bold = (el, t) => { const m = /^([^:]{2,60}):\s*(.*)$/.exec(t); if (m) { el.append($('b', '', m[1] + ':')); if (m[2]) el.append(' ' + m[2]); } else el.append(t); return el; };
    const ul = $('ul', 'sb-paycl'); let sub = null;
    String(P.cond || '').split('\n').map(x => x.trim()).filter(Boolean).forEach(line => {
      if (/^[–\-•+]\s*/.test(line)) { if (!sub) { sub = $('ul'); (ul.lastElementChild || ul).append(sub); } sub.append(bold($('li'), line.replace(/^[–\-•+]\s*/, ''))); }
      else { sub = null; ul.append(bold($('li', 'h'), line)); } });
    cd.append(ul.childElementCount ? ul : $('div', 'sb-note', 'Chưa có – bấm ⚙️ Sửa danh mục hồ sơ để nhập điều kiện thanh toán.')); W.append(cd);
    PAYK.forEach(([k, lb, nm]) => {
      const runs = (P.runs || []).filter(r => r.kind === k), hh = $('h3', 'sb-khh'); hh.append($('span', '', lb), $('small', '', (P.tpl[k] || []).length + ' hồ sơ · ' + ((P.copies || {})[k] || '')));
      if (!RO && !(k === 'qt' && runs.length)) { const ad = $('button', 'sb-btn ghost sm', '＋ ' + (k === 'qt' ? 'Lập hồ sơ quyết toán' : nm + (runs.length + 1))); ad.type = 'button';
        ad.addEventListener('click', () => { const PP = payOf(S); PP.runs.push({ id: uid(), kind: k, name: k === 'qt' ? nm : nm + (runs.length + 1), d: '', chk: {}, note: '' }); save(); render(true); }); hh.append(ad); }
      W.append(hh);
      if (!runs.length) { W.append($('div', 'sb-note', k === 'tt' ? 'Bấm "＋ Thanh toán đợt 1" để lập checklist hồ sơ cho kỳ thanh toán.' : 'Chưa lập.')); return; }
      const grid = $('div', 'sb-paygrid');
      runs.forEach(R => { const L = P.tpl[k] || [], done = L.filter((_, i) => R.chk[i]).length, card = $('div', 'sb-card sb-payrun' + (done === L.length && L.length ? ' ok' : ''));
        const top = $('div', 'sb-row'), nmI = $('input', 'sb-in'); nmI.value = R.name; nmI.setAttribute('aria-label', 'Tên đợt'); nmI.style.fontWeight = '800'; if (RO) nmI.readOnly = true; else nmI.addEventListener('change', () => { R.name = nmI.value; save(); });
        const dI = $('input', 'sb-in'); dI.type = 'date'; dI.value = R.d || ''; dI.title = 'Ngày nộp hồ sơ'; dI.setAttribute('aria-label', 'Ngày nộp'); dI.style.maxWidth = '150px'; if (RO) dI.readOnly = true; else dI.addEventListener('change', () => { R.d = dI.value; save(); });
        top.append(nmI, dI, $('b', 'sb-payn', done + '/' + L.length));
        if (!RO) top.append(delBtn(() => { P.runs.splice(P.runs.indexOf(R), 1); save(); render(true); }));
        card.append(top);
        const ul = $('ul', 'sb-paylist'); L.forEach((txt, i) => { const li = $('li'), ck = $('input'); ck.type = 'checkbox'; ck.checked = !!R.chk[i]; ck.setAttribute('aria-label', txt); if (RO) ck.disabled = true;
          ck.addEventListener('change', () => { if (ck.checked) R.chk[i] = today(); else delete R.chk[i]; save(); render(true); });
          li.append(ck, $('span', '', txt)); if (R.chk[i]) li.append($('small', '', '✓ ' + fd(R.chk[i] === true ? '' : R.chk[i]))); if (R.chk[i]) li.classList.add('ok'); ul.append(li); });
        card.append(ul);
        const nt = $('textarea', 'sb-in sb-ta sb-grow'); nt.rows = 1; nt.placeholder = 'Ghi chú (giá trị đề nghị, số công văn…)'; nt.value = R.note || ''; nt.setAttribute('aria-label', 'Ghi chú ' + R.name); if (RO) nt.readOnly = true; else nt.addEventListener('change', () => { R.note = nt.value; save(); });
        nt.addEventListener('input', () => grow(nt)); card.append(nt); grid.append(card); });
      W.append(grid);
    });
  }
  function payTplDlg(S) {
    const P = payOf(S), T = {};
    dialog('⚙️ Danh mục hồ sơ theo hợp đồng', b => {
      const cta = $('textarea', 'sb-in sb-ta'); cta.rows = 10; cta.value = P.cond || ''; T.cond = cta;
      b.append(lab('📌 Điều kiện thanh toán – mỗi ý 1 dòng; dòng bắt đầu bằng "–" là ý con; chữ trước dấu ":" tự in đậm', cta, true));
      b.append($('p', 'sb-p', 'Danh mục hồ sơ: mỗi dòng là 1 hồ sơ. Các đợt đã lập dùng danh mục mới (dấu tích theo thứ tự dòng).'));
      PAYK.forEach(([k, lb]) => { const ta = $('textarea', 'sb-in sb-ta'); ta.rows = Math.max(3, (P.tpl[k] || []).length + 1); ta.value = (P.tpl[k] || []).join('\n'); const cp = $('input', 'sb-in'); cp.value = (P.copies || {})[k] || ''; cp.placeholder = 'Số bộ (vd 04 bộ)';
        T[k] = [ta, cp]; b.append(lab(lb, ta, true), lab('Số bộ – ' + lb, cp, true)); });
    }, () => { P.cond = T.cond.value.trim(); PAYK.forEach(([k]) => { P.tpl[k] = T[k][0].value.split('\n').map(x => x.trim()).filter(Boolean); (P.copies = P.copies || {})[k] = T[k][1].value.trim(); }); save(); render(true); toast('⚙️ Đã lưu danh mục hồ sơ'); });
  }
  // ---------- 💰 CHI PHÍ ----------
  function cost(W, S) {
    const B = S.budget.reduce((a, b) => a + num(b.est), 0), C = spent(S), I = S.incomes.reduce((a, x) => a + num(x.amt), 0), debt = S.costs.filter(x => !x.paid).reduce((a, x) => a + num(x.amt), 0);
    sec(W, '💰 Chi phí & dòng tiền');
    const k = $('div', 'sb-kpis');
    const DV = boqDoneVal(S.boq);
    k.append(kpi('Giá trị HĐ', short(num(S.value)), S.valuePre ? 'trước thuế ' + short(num(S.valuePre)) : ''), ...(S.boq ? [kpi('Đã thực hiện', short(DV), (S.boq.pre ? Math.round(DV / S.boq.pre * 1000) / 10 : 0).toLocaleString('vi-VN') + '% giá trị HĐ (trước thuế)', DV ? 'good' : '')] : []), kpi('Dự toán', short(B)), kpi('Đã chi', short(C), B ? Math.round(C / B * 100) + '% dự toán' : '', C > B && B ? 'bad' : ''), kpi('Còn lại', short(B - C), '', B - C < 0 ? 'bad' : ''),
      kpi('Đã thu (CĐT)', short(I)), kpi('Dòng tiền', short(I - C), I - C < 0 ? 'đang ứng tiền' : '', I - C < 0 ? 'bad' : 'good'), kpi('Công nợ phải trả', short(debt), '', debt ? 'warn' : ''));
    W.append(k);
    sec(W, 'Ngân sách theo hạng mục', S.boq ? 'Tự lấy theo bảng khối lượng hợp đồng bên dưới – khoản chi chọn đúng nhóm để theo dõi % sử dụng' : '');
    W.append(table(S.budget, [{ k: 'name', lb: 'Hạng mục', t: 'text', ph: 'Phần thô / Điện nước / Hoàn thiện…' }, { k: 'est', lb: 'Dự toán', t: 'money', w: '150px' },
      { k: 'sp', lb: 'Đã chi', t: 'calc', w: '130px', f: b => money(spent(S, b.id)) }, { k: 'pc', lb: '% sử dụng', t: 'calc', w: '150px', f: b => { const e = num(b.est), s = spent(S, b.id), w = $('div', 'sb-pcw'); w.append(bar(e ? s / e * 100 : 0, s > e && e ? 'bad' : ''), $('span', '', e ? Math.round(s / e * 100) + '%' : '')); return w; } }],
    { list: S.budget, add: () => ({ id: uid(), name: '', est: 0 }), addLb: '＋ Thêm hạng mục dự toán', empty: 'Chưa có dự toán – thêm hạng mục để theo dõi % sử dụng' }));
    boqView(W, S);
    sec(W, 'Chi (vật tư, nhân công, thiết bị, khác)');
    const cats = () => [['', '—'], ...S.budget.map(b => [b.id, b.name || '(chưa đặt tên)'])];
    W.append(table(S.costs.slice().sort((a, b) => (b.d || '').localeCompare(a.d || '')), [
      { k: 'd', lb: 'Ngày', t: 'date', w: '128px' }, { k: 'cat', lb: 'Hạng mục', t: 'sel', o: cats, w: '15%' }, { k: 't', lb: 'Nội dung', t: 'text', rr: false },
      { k: 'who', lb: 'Trả cho (tổ đội / NCC)', t: 'text', w: '15%', rr: false }, { k: 'amt', lb: 'Số tiền', t: 'money', w: '130px' }, { k: 'paid', lb: 'Đã trả', t: 'chk', w: '58px' }
    ], { list: S.costs, add: () => ({ id: uid(), d: today(), cat: '', t: '', who: '', amt: 0, paid: true }), addLb: '＋ Thêm khoản chi', cls: x => x.paid ? '' : 'warnrow' }));
    sec(W, 'Thu (chủ đầu tư tạm ứng / thanh toán)');
    W.append(table(S.incomes.slice().sort((a, b) => (b.d || '').localeCompare(a.d || '')), [{ k: 'd', lb: 'Ngày', t: 'date', w: '128px' }, { k: 't', lb: 'Nội dung', t: 'text', ph: 'Tạm ứng đợt 1', rr: false }, { k: 'amt', lb: 'Số tiền', t: 'money', w: '150px' }],
      { list: S.incomes, add: () => ({ id: uid(), d: today(), t: '', amt: 0 }), addLb: '＋ Thêm khoản thu' }));
    // công nợ theo đối tượng
    const debts = new Map(); S.costs.filter(x => !x.paid && num(x.amt)).forEach(x => { const k = (x.who || '(chưa ghi)').trim(); debts.set(k, (debts.get(k) || 0) + num(x.amt)); });
    const g = $('div', 'sb-grid');
    if (debts.size) { const c = card('Công nợ phải trả'), u = $('ul', 'sb-list'); [...debts].sort((a, b) => b[1] - a[1]).forEach(([k, v]) => { const li = $('li'); li.append($('span', '', k), $('b', 'bad', money(v) + ' ₫')); u.append(li); }); c.append(u); g.append(c); }
    // dòng tiền theo tháng
    const M = new Map(); const put = (d, k, v) => { if (!d) return; const m = d.slice(0, 7); const o = M.get(m) || { thu: 0, chi: 0 }; o[k] += v; M.set(m, o); };
    S.incomes.forEach(x => put(x.d, 'thu', num(x.amt))); S.costs.forEach(x => put(x.d, 'chi', num(x.amt)));
    if (M.size) { const c = card('Dòng tiền theo tháng', debts.size ? '' : 'wide'), ks = [...M.keys()].sort(), mx = Math.max(...[...M.values()].flatMap(o => [o.thu, o.chi]), 1); let cum = 0;
      const ch = $('div', 'sb-cf'); ks.forEach(m => { const o = M.get(m); cum += o.thu - o.chi; const col = $('div', 'sb-cfc'), bs = $('div', 'sb-cfb'), a = $('i', 'thu'), b2 = $('i', 'chi'); a.style.height = o.thu / mx * 100 + '%'; b2.style.height = o.chi / mx * 100 + '%'; a.title = 'Thu ' + money(o.thu); b2.title = 'Chi ' + money(o.chi); bs.append(a, b2);
        col.append(bs, $('span', '', 'T' + (+m.slice(5)) + '/' + m.slice(2, 4)), $('small', cum < 0 ? 'bad' : 'good', short(cum))); ch.append(col); });
      c.append(ch, $('div', 'sb-legend', '▮ xanh = thu · ▮ cam = chi · số dưới = dòng tiền luỹ kế')); g.append(c); }
    if (g.children.length) W.append(g);
  }

  // ---------- ⚠️ VẤN ĐỀ ----------
  function issue(W, S) {
    const d = today();
    sec(W, '⚠️ Vấn đề & phê duyệt', 'Mỗi vấn đề phải có người chịu trách nhiệm và hạn xử lý');
    const F = [['open', 'Đang mở', S.issues.filter(x => x.st !== 'dong').length], ['cd', 'Chờ duyệt', S.issues.filter(x => x.st === 'cd').length], ['late', 'Quá hạn', S.issues.filter(x => x.st !== 'dong' && x.due && x.due < d).length], ['dong', 'Đã xong', S.issues.filter(x => x.st === 'dong').length], ['all', 'Tất cả', S.issues.length]];
    W.append(chips(F, flt.issue, v => { flt.issue = v; render(true); }));
    const pick = { open: x => x.st !== 'dong', cd: x => x.st === 'cd', late: x => x.st !== 'dong' && x.due && x.due < d, dong: x => x.st === 'dong', all: () => true }[flt.issue];
    W.append(table(S.issues.filter(pick).sort((a, b) => (a.st === 'dong') - (b.st === 'dong') || (a.due || '9').localeCompare(b.due || '9')), [
      { k: 'd', lb: 'Ngày', t: 'date', w: '124px' }, { k: 'type', lb: 'Loại', t: 'sel', o: ITYPE, w: '112px' }, { k: 't', lb: 'Vấn đề', t: 'area', rr: false, rows: 1 },
      { k: 'prop', lb: 'Đề xuất xử lý', t: 'area', rr: false, rows: 1 }, { k: 'who', lb: 'Người chịu TN', who: true, t: 'text', w: '11%', rr: false },
      { k: 'due', lb: 'Hạn', t: 'date', w: '124px', on: x => todoPush(x, false) }, { k: 'st', lb: 'Trạng thái', t: 'sel', o: IST, w: '108px', on: x => { if (x.st === 'dong') x.closed = d; todoPush(x, false); } }, { k: 'res', lb: 'Kết quả', t: 'area', rr: false, rows: 1 }
    ], { list: S.issues, add: () => ({ id: uid(), d, type: 'ht', t: '', prop: '', who: '', due: addD(d, 2), st: 'mo', res: '' }), addLb: '＋ Thêm vấn đề', empty: 'Không có vấn đề nào ở bộ lọc này', cls: x => (x.st === 'dong' ? 'done' : '') + (x.st !== 'dong' && x.due && x.due < d ? ' late' : ''), extra: (x, td) => WEB || td.append(bellBtn(x, () => (lbl(ITYPE, x.type) ? '[' + lbl(ITYPE, x.type) + '] ' : '') + (x.t || '').split('\n')[0], S)) }));
  }

  // ---------- 📁 HỒ SƠ ----------
  const fileUrl = v => 'file:///' + v.trim().replace(/^file:\/+/i, '').replace(/\\/g, '/').split('/').map(x => encodeURIComponent(x).replace(/%3A/gi, ':')).join('/') + (/[\\/]$/.test(v.trim()) ? '' : '/');
  const fileOk = () => new Promise(res => { try { chrome.extension.isAllowedFileSchemeAccess(ok => res(!!ok)); } catch { res(false); } });
  // V1.4.2: đọc thư mục thật trên máy (cần bật "Cho phép truy cập URL tệp") – Chrome trả trang liệt kê có addRow("tên", …, 1 = thư mục)
  const lsDir = path => new Promise(res => { try { const x = new XMLHttpRequest(); x.open('GET', fileUrl(path)); x.timeout = 4000;
    x.onload = () => { const out = [], re = /addRow\("((?:[^"\\]|\\.)*)","((?:[^"\\]|\\.)*)",(\d)/g; let m; while ((m = re.exec(x.responseText || ''))) { let n = ''; try { n = decodeURIComponent(m[2]).replace(/\/$/, ''); } catch {} if (!n) { try { n = JSON.parse('"' + m[1] + '"'); } catch { n = m[1]; } } if (m[3] === '1' && n !== '..' && n !== '.' && !/^[._$~]/.test(n)) out.push(n); } res(/addRow|start\(/.test(x.responseText || '') ? out : null); };
    x.onerror = x.ontimeout = () => res(null); x.send(); } catch { res(null); } });
  const byName = (a, b) => a.localeCompare(b, 'vi', { numeric: true });
  async function scanDir(base) {
    const top = await lsDir(base); if (!top) return null;
    const t = []; for (const f of top.sort(byName).slice(0, 60)) { const sub = await lsDir(base + '\\' + f); t.push([f, (sub || []).sort(byName).slice(0, 80)]); }
    return t;
  }
  // Ghép cây chuẩn + cây thật: chuẩn mà máy chưa có → "miss", máy có mà chuẩn không có → "new"
  function mergeTree(sc) {
    if (!sc) return FTREE.map(([k, v]) => [k, v.map(c => [c, ''])]);
    const M = new Map(sc.map(([k, v]) => [k, v])), out = [];
    const keys = [...new Set([...FTREE.map(x => x[0]), ...sc.map(x => x[0])])].sort(byName);
    for (const k of keys) { const std = (FTREE.find(x => x[0] === k) || [k, null])[1], disk = M.get(k);
      const subs = [...new Set([...(std || []), ...(disk || [])])].sort(byName).map(c => [c, disk ? (disk.includes(c) ? (std && std.includes(c) ? '' : 'new') : 'miss') : '']);
      out.push([k, subs, !disk ? 'miss' : !std ? 'new' : '']); }
    return out;
  }
  async function openPath(v) {
    if (!v) return; if (/^https?:\/\//i.test(v)) { chrome.tabs.create({ url: v }).catch(() => window.open(v, '_blank')); return; }
    if (await fileOk()) { chrome.tabs.create({ url: fileUrl(v) }).catch(() => toast('⚠ Không mở được – kiểm tra lại đường dẫn')); return; }
    try { await navigator.clipboard.writeText(v); } catch {}
    dialog('📁 Cần bật 1 lần để mở thư mục', b => {
      const ol = $('ol', 'sb-ol'); [['Bấm ', '⚙️ Mở cài đặt HaoHao', ' bên dưới.'], ['Bật ', 'Cho phép truy cập vào URL tệp', ' (Allow access to file URLs).'], ['Quay lại bấm ', '📁', ' lần nữa.']].forEach(([a, x, c]) => { const li = $('li'); li.append(a, $('b', '', x), c); ol.append(li); });
      b.append(ol, $('p', 'sb-p', 'Đường dẫn đã được chép sẵn – mở bằng File Explorer: Win + E, Ctrl + L, Ctrl + V.'));
    }, () => { chrome.tabs.create({ url: 'chrome://extensions/?id=' + chrome.runtime.id }).catch(() => {}); }, '⚙️ Mở cài đặt HaoHao');
  }
  const folderName = S => (S.code || 'DA001') + '_' + (S.name || 'CONG_TRINH').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
  // V1.6.7: Shopdrawing + QA/QC = DANH MỤC HỒ SƠ TRÌNH DUYỆT theo mẫu file của anh Nhật
  function subTable(W, S, G, idx, pk) {
    const [g, nm, full] = G, all = S.subs.filter(x => x.grp === g), list = all.filter(pk);
    const c = $('section', 'sb-khs'), hh = $('h3', 'sb-khh'); hh.append($('span', '', idx + '. ' + g + ' – ' + nm), $('small', '', all.length + ' hồ sơ' + (all.filter(subBad).length ? ' · ' + all.filter(subBad).length + ' cần xử lý' : ''))); hh.title = full; c.append(hh);
    c.append(table(list, [
      { k: 'stt', lb: 'STT', t: 'calc', w: '34px', f: x => idx + '.' + (all.indexOf(x) + 1) },
      { k: 'code', lb: 'Mã số kiểm soát', t: 'calc', w: '182px', f: x => { const el = $('input', 'sb-in sb-scode' + (x.mcode ? ' man' : '')); el.value = subCode(S, x); el.title = el.value;   // V1.9.8: cột cố định 182px – đủ mã chuẩn el.placeholder = subAuto(S, x); el.setAttribute('aria-label', 'Mã số kiểm soát');
        el.title = x.mcode ? 'Mã sửa tay – xoá trắng rồi Enter để quay về mã tự tạo (' + subAuto(S, x) + ')' : 'Mã tự tạo – gõ để sửa tay';
        if (RO) el.readOnly = true; else el.addEventListener('change', () => { const v = el.value.trim(); if (!v || v === subAuto(S, x)) delete x.mcode; else { x.mcode = v; const k = subManNo(v); if (k) x.no = String(k).padStart(3, '0'); } save(); render(true); });   // V2.0.4: sửa tay …_002 → STT số 002, dòng sau tự lên 003
        return el; } },
      { k: 'r', lb: 'R', t: 'calc', w: '44px', f: x => { const el = $('input', 'sb-in sb-rv'); el.value = rv(x); el.title = 'Phiên bản – sửa được (vd R02)' + (subHist(x) ? '\n' + subHist(x) : ''); el.setAttribute('aria-label', 'Phiên bản R');   // V1.9.5: cột R sửa tay
        if (RO) el.readOnly = true; else el.addEventListener('change', () => { const n = parseInt(String(el.value).replace(/\D/g, ''), 10); if (!(n >= 0) || n > 99) { el.value = rv(x); return; } x.rev = n; if (!(x.hist || []).some(h => h.r === n)) (x.hist = x.hist || []).push({ r: n, d: x.d || today() }); save(); render(true); });
        return el; } },
      { k: 't', lb: 'Mô tả trình duyệt', t: 'area', rows: 1, ph: g === 'SHD' ? 'Bản vẽ xây tường tầng 2 khối H2' : 'Nội dung hồ sơ', rr: false },
      { k: 'd', lb: 'Ngày trình', t: 'date', w: '104px', on: x => { const h = (x.hist || []).find(z => z.r === (+x.rev || 0)); if (h) h.d = x.d; else (x.hist = x.hist || []).push({ r: +x.rev || 0, d: x.d }); } },
      { k: 'st', lb: 'Tình trạng phê duyệt', t: 'sel', o: SST, w: '150px', on: x => { const h = (x.hist || []).find(z => z.r === (+x.rev || 0)); if (h && ['A', 'B', 'BC', 'C'].includes(x.st) && !h.p) h.p = today(); } },
      { k: 'who', lb: 'Người thực hiện', who: true, t: 'text', w: '96px', rr: false },
      { k: 'dl', lb: 'Deadline', t: 'date', w: '104px' }   // V1.9.6: bỏ cột Ghi chú (dữ liệu cũ vẫn giữ, vẫn xuất Excel)
    ], { list: S.subs, num: false, empty: all.length ? 'Không có hồ sơ nào ở bộ lọc này' : 'Chưa có hồ sơ ' + g,
      extra: (r, x) => { if (!RO) { const b = $('button', 'sb-btn ghost sm', '↻'); b.type = 'button'; b.title = 'Trình lại: tăng Rev (' + rv(r) + ' → R' + String((+r.rev || 0) + 1).padStart(2, '0') + '), ngày trình = hôm nay';
          b.addEventListener('click', () => { r.rev = (+r.rev || 0) + 1; r.d = today(); r.st = 'tr'; r.hc = ''; if (r.mcode) r.mcode = /_R\d{2}$/.test(r.mcode) ? r.mcode.replace(/_R\d{2}$/, '_' + rv(r)) : r.mcode; (r.hist = r.hist || []).push({ r: r.rev, d: r.d }); save(); render(true); toast('↻ Đã tạo lần trình ' + rv(r)); }); x.append(b); }
        { const n = r.cv && Array.isArray(r.cv.items) ? r.cv.items.filter(z => (z.lv || 'd') === 'd').length : 0, cb = $('button', 'sb-btn ghost sm', '📄' + (n ? ' ' + n : '')); cb.type = 'button';   // V1.9.0: Cover hồ sơ trình + mục lục
          cb.title = 'Cover hồ sơ trình (bìa Yêu cầu phê duyệt + mục lục' + (n ? ' ' + n + ' tài liệu' : '') + ') – xuất bộ hồ sơ PDF bấm mã nhảy trang';
          cb.addEventListener('click', () => coverOpen(S, r)); x.append(cb); }
        dirCell(r, S, x); },
      add: () => ({ id: uid(), grp: g, no: subNext(S, g), rev: 0, t: '', d: today(), st: 'tk', hc: '', who: data.lastWho || '', dl: '', note: '', hist: [{ r: 0, d: today() }] }), addLb: '＋ Thêm hồ sơ ' + g,
      cls: x => (x.st === 'A' || x.st === 'B' ? 'okrow' : x.st === 'huy' ? 'cancel' : '') + (subBad(x) ? ' late lateBg' : '') }));   // V2.0.4: đã duyệt → nền xanh (không gạch); Hủy vẫn gạch
    W.append(c);
  }
  // 📄 V1.9.0: mở trang Cover (cover.html) – máy tính; điện thoại / bản xem: chỉ xem mục lục
  function coverOpen(S, x) {
    if (!WEB && !RO && !GUEST) { const u = 'cover.html?s=' + encodeURIComponent(S.id) + '&x=' + encodeURIComponent(x.id) + '&c=' + encodeURIComponent(subCode(S, x));
      try { if (chrome.tabs && chrome.tabs.create) { chrome.tabs.create({ url: chrome.runtime.getURL(u) }); return; } } catch {} window.open(u, '_blank'); return; }
    if (!RO && (WEB || GUEST)) { save(); const u = SB_API + '/shop/cover-ct.html?s=' + encodeURIComponent(S.id) + '&x=' + encodeURIComponent(x.id) + '&c=' + encodeURIComponent(subCode(S, x)) + (GUEST ? '&g=' + encodeURIComponent(GUEST.o) : '');   // V2.1.9: web + người được chia sẻ (Thành viên) sửa được Cover
      setTimeout(() => window.open(u, '_blank'), 450); return; }
    const it = x.cv && Array.isArray(x.cv.items) ? x.cv.items : [], so = (x.cv && x.cv.so) || subCode(S, x);
    dialog('📄 Mục lục hồ sơ ' + so, b => {
      if (!it.length) return b.append($('p', 'sb-p', 'Chưa có tài liệu. Lập Cover và chọn file ở HaoHao trên máy tính (nút 📄 ở dòng hồ sơ).'));
      const t = $('table', 'sb-t'), th = $('tr'); ['Stt', 'Tên hồ sơ', 'Có', 'Ghi chú'].forEach(l => th.append($('th', '', l))); const hd = $('thead'); hd.append(th); t.append(hd);
      const tb = $('tbody'); let p = 0, g = 0, d = 0; it.forEach(z => { const lv = z.lv || 'd', r = $('tr'), co = z.co === 1 ? 1 : 0;   // V1.9.1: danh mục 3 cấp
        if (lv === 'p') { g = 0; r.append($('td', '', String.fromCharCode(65 + p++ % 26)), $('td', '', String(z.t || '').toUpperCase()), $('td'), $('td')); r.style.fontWeight = '800'; }
        else if (lv === 'g') { r.append($('td', '', String(++g)), $('td', '', z.t || ''), $('td'), $('td')); r.style.fontWeight = '700'; }
        else { d++; r.append($('td', 'sb-scode', '-' + String(d).padStart(2, '0')), $('td', '', z.t || ''), $('td', '', co ? '✓ Có' : '✗ Không'), $('td', '', z.note || '')); r.style.fontStyle = 'italic'; }
        tb.append(r); }); t.append(tb);
      const w = $('div', 'sb-tw'); w.append(t); b.append(w, $('p', 'sb-p', 'Điện thoại chỉ xem danh mục – sửa và xuất PDF ở HaoHao trên máy tính.'));
    }, () => {}, 'Đóng');
  }
  function subHead(W, S, title, groups, key) {
    const L0 = S.subs.filter(x => groups.some(G => G[0] === x.grp));
    const F = [['all', 'Tất cả', L0.length], ['cho', 'Chờ phản hồi', L0.filter(x => x.st === 'tr').length], ['lai', 'Cần trình lại', L0.filter(x => x.st === 'C' || x.st === 'BC').length], ['late', 'Quá deadline', L0.filter(subLate).length], ['ok', 'Đã duyệt A/B', L0.filter(x => x.st === 'A' || x.st === 'B').length]];
    const h = sec(W, title); h.classList.add('sb-sechf'); const fs = flt[key] || 'all'; h.append(chips(F, fs, v => { flt[key] = v; render(true); }));
    const bar = $('div', 'sb-row sb-subbar sb-noprint'), pre = $('input', 'sb-in'); pre.value = S.subPre || ''; pre.placeholder = subPre(S); pre.setAttribute('aria-label', 'Tiền tố mã số kiểm soát'); pre.style.maxWidth = '220px';
    if (RO || GL()) pre.readOnly = true; pre.addEventListener('change', () => { S.subPre = pre.value.trim().toUpperCase().replace(/\s+/g, '_'); save(); render(true); });
    const ex = $('button', 'sb-btn ghost sm', '📤 Xuất Excel'); ex.type = 'button'; ex.addEventListener('click', () => subExport(S, groups, title));
    bar.append($('span', 'sb-fl', 'Tiền tố mã'), pre, $('small', '', 'vd mã: ' + subCode(S, { d: today(), grp: groups[0][0], no: '001', rev: 0 })), ex); W.append(bar);
    return { all: () => true, cho: x => x.st === 'tr', lai: x => x.st === 'C' || x.st === 'BC', late: subLate, ok: x => x.st === 'A' || x.st === 'B' }[fs] || (() => true);
  }
  // V2.2.3: Excel CÓ ĐỊNH DẠNG (tự ghi file .xlsx bằng JSZip – SheetJS bản miễn phí không ghi được màu)
  async function xlsxStyled(name, sheet, cols, rows, opt = {}) {
    if (!window.JSZip) await new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = 'lib/khtc/jszip.min.js'; sc.onload = ok; sc.onerror = no; document.head.append(sc); });
    const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
    const F = [], FI = [], B = [], X = [], key = new Map();   // font, fill, border, cellXfs
    const idx = (arr, xml) => { let i = arr.indexOf(xml); if (i < 0) { arr.push(xml); i = arr.length - 1; } return i; };
    F.push('<font><sz val="11"/><name val="Arial"/></font>'); FI.push('<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'); B.push('<border><left/><right/><top/><bottom/><diagonal/></border>'); X.push('<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>');
    const st = o => { if (!o) return 0; const k = JSON.stringify(o); if (key.has(k)) return key.get(k);
      const f = idx(F, '<font>' + (o.b ? '<b/>' : '') + (o.i ? '<i/>' : '') + '<sz val="' + (o.sz || 11) + '"/><color rgb="FF' + (o.c || '1F2937') + '"/><name val="Arial"/></font>');
      const fi = o.bg ? idx(FI, '<fill><patternFill patternType="solid"><fgColor rgb="FF' + o.bg + '"/><bgColor indexed="64"/></patternFill></fill>') : 0;
      const bd = o.bd ? idx(B, '<border><left style="' + (o.bl || 'thin') + '"><color rgb="FF' + (o.blc || 'CBD2E1') + '"/></left><right style="thin"><color rgb="FFCBD2E1"/></right><top style="thin"><color rgb="FFCBD2E1"/></top><bottom style="thin"><color rgb="FFCBD2E1"/></bottom><diagonal/></border>') : 0;
      X.push('<xf numFmtId="0" fontId="' + f + '" fillId="' + fi + '" borderId="' + bd + '" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"' + (o.h ? ' horizontal="' + o.h + '"' : '') + (o.w ? ' wrapText="1"' : '') + '/></xf>');
      key.set(k, X.length - 1); return X.length - 1; };
    const colL = n => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
    const merges = []; let xml = '';
    rows.forEach((r, ri) => { const R = ri + 1; xml += '<row r="' + R + '"' + (r.ht ? ' ht="' + r.ht + '" customHeight="1"' : '') + '>';
      r.c.forEach((c, ci) => { const ref = colL(ci) + R, o = c && typeof c === 'object' && !Array.isArray(c) ? c : { v: c }, s = st(o.s || r.s);
        xml += o.v === '' || o.v == null ? (s ? '<c r="' + ref + '" s="' + s + '"/>' : '') : '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + esc(o.v) + '</t></is></c>'; });
      xml += '</row>'; if (r.merge) merges.push('A' + R + ':' + colL(r.merge - 1) + R); });
    const sheetXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
      + '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" zoomScale="90">' + (opt.freeze ? '<pane ySplit="' + opt.freeze + '" topLeftCell="A' + (opt.freeze + 1) + '" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews>'
      + '<sheetFormatPr defaultRowHeight="18"/><cols>' + cols.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>'
      + '<sheetData>' + xml + '</sheetData>' + (merges.length ? '<mergeCells count="' + merges.length + '">' + merges.map(m => '<mergeCell ref="' + m + '"/>').join('') + '</mergeCells>' : '')
      + '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
    const stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="' + F.length + '">' + F.join('') + '</fonts><fills count="' + FI.length + '">' + FI.join('') + '</fills><borders count="' + B.length + '">' + B.join('') + '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + X.length + '">' + X.join('') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    const z = new JSZip();
    z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
    z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    z.file('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + esc(sheet.slice(0, 31)) + '" sheetId="1" r:id="rId1"/></sheets></workbook>');
    z.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    z.file('xl/worksheets/sheet1.xml', sheetXml); z.file('xl/styles.xml', stylesXml);
    const blob = await z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.xlsx'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function subExport(S, groups, title) {   // V2.2.3: xuất đúng màu như bảng QA/QC Shop
    const head = ['STT', 'NỘI DUNG TRÌNH DUYỆT', 'MÃ SỐ KIỂM SOÁT', 'R', 'MÔ TẢ TRÌNH DUYỆT', 'SỐ', 'NGÀY TRÌNH', 'TÌNH TRẠNG PHÊ DUYỆT', 'TÌNH TRẠNG BẢN CỨNG', 'NGƯỜI THỰC HIỆN', 'GHI CHÚ', 'DEADLINE'];
    for (let i = 0; i <= 4; i++) head.push('Ngày trình R0' + i, 'Ngày phản hồi R0' + i);
    const N = head.length, NAVY = '23305E';
    const T = { s: { b: 1, sz: 15, c: NAVY } }, I = { s: { sz: 11, c: '374151' } };
    const rows = [{ c: [{ v: 'DANH MỤC HỒ SƠ TRÌNH DUYỆT VÀ TÌNH TRẠNG', ...T }], merge: N, ht: 26 }, { c: [{ v: 'DỰ ÁN / PROJECT : ' + S.name, ...I }], merge: N }, { c: [{ v: 'CHỦ ĐẦU TƯ / OWNER : ' + (S.owner || ''), ...I }], merge: N }, { c: [{ v: 'ĐỊA ĐIỂM XÂY DỰNG / ADDRESS : ' + (S.addr || ''), ...I }], merge: N }, { c: [] },
      { c: head.map(v => ({ v, s: { b: 1, sz: 10, c: 'FFFFFF', bg: NAVY, bd: 1, h: 'center', w: 1 } })), ht: 32 }];
    groups.forEach((G, gi) => { const L = S.subs.filter(x => x.grp === G[0]);
      rows.push({ c: Array.from({ length: N }, (_, k) => ({ v: k === 0 ? String(gi + 1) : k === 1 ? G[0] + ' – ' + G[1] + ' (' + L.length + ' hồ sơ)' : '', s: { b: 1, sz: 11, c: NAVY, bg: 'E8EEF9', bd: 1, h: k === 0 ? 'center' : undefined } })), ht: 22 });
      L.forEach((x, i) => { const ok = x.st === 'A' || x.st === 'B', cancel = x.st === 'huy', bad = !ok && !cancel && subBad(x);
        const bg = ok ? 'E6F4EC' : bad ? 'FFF3EF' : undefined, fc = cancel ? '9CA3AF' : '1F2937', bl = ok ? 'thick' : bad ? 'thick' : undefined, blc = ok ? '1F7A4A' : bad ? 'C4401F' : undefined;
        const base = (o = {}) => ({ sz: 10, c: fc, bg, bd: 1, ...o });
        const stc = x.st === 'A' || x.st === 'B' ? '1F7A4A' : x.st === 'C' ? 'C4401F' : x.st === 'BC' ? 'B7791F' : x.st === 'tr' ? '2563EB' : fc;
        const v = [(gi + 1) + '.' + (i + 1), G[2], subCode(S, x), rv(x), x.t || '', x.no || '', fdFull(x.d), lbl(SST, x.st), lbl(SHC, x.hc).replace('—', ''), x.who || '', x.note || '', fdFull(x.dl)];
        for (let k = 0; k <= 4; k++) { const h = (x.hist || []).find(z => z.r === k) || {}; v.push(fdFull(h.d), fdFull(h.p)); }
        rows.push({ c: v.map((val, k) => ({ v: val, s: base(k === 0 ? { h: 'center', bl, blc } : k === 2 || k === 3 ? { b: 1 } : k === 7 ? { b: ok || x.st === 'C' ? 1 : 0, c: stc } : k === 4 || k === 1 || k === 10 ? { w: 1 } : k >= 5 && k !== 9 ? { h: 'center' } : {}) })), ht: 20 }); });
      if (!L.length) rows.push({ c: Array.from({ length: N }, (_, k) => ({ v: k === 1 ? 'Chưa có hồ sơ ' + G[0] : '', s: { i: 1, sz: 10, c: '9CA3AF', bd: 1 } })) }); });
    const name = 'DANH_MUC_TRINH_DUYET_' + subPre(S) + '_' + today().replace(/-/g, '');
    try { await xlsxStyled(name, 'DM trình duyệt hồ sơ', [7, 26, 30, 6, 46, 6, 12, 26, 20, 16, 26, 12, ...Array(10).fill(13)], rows, { freeze: 6 }); toast('📤 Đã xuất ' + name + '.xlsx (có màu như bảng)'); }
    catch (e) {
      const csv = '﻿' + rows.map(r => r.c.map(c => { const v = c && typeof c === 'object' ? c.v : c; return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(',')).join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('📤 Đã xuất ' + name + '.csv (mở bằng Excel)');
    }
  }

  function shopdraw(W, S) { const pk = subHead(W, S, '📐 Danh mục Shopdrawing trình duyệt', [SHDG], 'sd'); subTable(W, S, SHDG, 1, pk); }
  function qaqc(W, S) {   // V1.6.8: 1 tab chung, thứ tự nhóm theo file mẫu: MTS · SHD · MAA · OTS · HSE · SCH · RFA · RFI · NT
    const GS = [SGRP[0], SHDG, SGRP[2], SGRP[3], SGRP[4], SGRP[1], SGRP[5], SGRP[6]];
    const pk = subHead(W, S, '✅ Danh mục hồ sơ trình duyệt – QA/QC & Shopdrawing', GS, 'qs');
    GS.forEach((G, i) => subTable(W, S, G, i + 1, pk));
    // ✅ V1.6.4: hồ sơ QA/QC
    { const L0 = S.qas, F = [['all', 'Tất cả', L0.length], ['cho', 'Chờ', L0.filter(x => x.res === 'cho').length], ['bad', 'Không đạt / NCR', L0.filter(qaBad).length], ...QTYPE.map(([v, l]) => [v, l, L0.filter(x => x.type === v).length])];
      const h = sec(W, '9. NT – Nghiệm thu / NCR'); h.classList.add('sb-sechf'); const fs = flt.qa || 'all';
      h.append(chips(F, fs, v => { flt.qa = v; render(true); }));
      const pk = fs === 'all' ? () => true : fs === 'cho' ? x => x.res === 'cho' : fs === 'bad' ? qaBad : x => x.type === fs;
      W.append(table(L0.slice().sort((a, b) => String(b.d || '').localeCompare(String(a.d || ''))).filter(pk), [
        { k: 'type', lb: 'Loại', t: 'sel', o: QTYPE, w: '170px' }, { k: 't', lb: 'Nội dung / vị trí', t: 'area', rows: 1, ph: 'Cốt thép cột trục A1–A5 tầng 2', rr: false },
        { k: 'd', lb: 'Ngày', t: 'date', w: '128px' }, { k: 'res', lb: 'Kết quả', t: 'sel', o: QRES, w: '124px' },
        { k: 'who', lb: 'Người phụ trách', who: true, t: 'text', w: '12%', rr: false }, { k: 'note', lb: 'Ghi chú', t: 'area', rows: 1, rr: false }
      ], { list: S.qas, extra: (r, x) => dirCell(r, S, x), add: () => ({ id: uid(), type: fs !== 'all' && fs !== 'cho' && fs !== 'bad' ? fs : 'ntcv', t: '', d: today(), res: 'cho', who: data.lastWho || '', note: '' }), addLb: '＋ Thêm hồ sơ QA/QC', empty: 'Không có hồ sơ nào ở bộ lọc này',
        cls: x => (x.res === 'dat' || x.res === 'kp' ? 'done' : '') + (qaBad(x) ? ' late lateBg' : '') })); }
    }
  function file(W, S) {
    sec(W, '📁 Hồ sơ công trình');
    const c = card('Thư mục gốc của công trình', 'wide'), g = $('div', 'sb-fg');
    const dr = field(S, { k: 'dir', lb: 'Thư mục', t: 'text', ph: 'D:\\DU_AN_XAY_DUNG\\01_' + folderName(S) });
    g.append(lab('Thư mục trên máy', dr, true), lab('Link Google Drive / OneDrive (nếu có)', field(S, { k: 'drive', lb: 'Drive', t: 'text', ph: 'https://drive.google.com/…' }), true)); c.append(g);
    const row = $('div', 'sb-row');
    const op = $('button', 'sb-btn sm', '📁 Mở thư mục'); op.type = 'button'; op.addEventListener('click', () => S.dir ? openPath(S.dir) : toast('Nhập đường dẫn thư mục trước'));
    const dv = $('button', 'sb-btn ghost sm', '☁️ Mở Drive'); dv.type = 'button'; dv.addEventListener('click', () => S.drive ? openPath(S.drive) : toast('Chưa có link Drive'));
    const ps = $('button', 'sb-btn ghost sm', '⚡ Chép lệnh tạo cây thư mục chuẩn'); ps.type = 'button'; ps.title = 'Dán vào PowerShell (Win + X → Terminal) để tạo đủ thư mục chính 00–11, 99 và các thư mục con';
    ps.addEventListener('click', async () => {
      const base = (S.dir || ('D:\\DU_AN_XAY_DUNG\\01_' + folderName(S))).replace(/[\\/]+$/, '');
      const cmd = '$g = "' + base.replace(/"/g, '') + '"; ' + '@(' + FPATHS.map(x => "'" + x + "'").join(', ') + ') | ForEach-Object { New-Item -ItemType Directory -Force -Path (Join-Path $g $_) | Out-Null }; explorer $g';
      try { await navigator.clipboard.writeText(cmd); toast('⚡ Đã chép – mở PowerShell, dán (Ctrl+V), Enter'); } catch { dialog('⚡ Lệnh tạo thư mục', b => { const t = $('textarea', 'sb-in sb-ta'); t.rows = 6; t.value = cmd; b.append(t); }, () => {}, 'Đóng'); }
    });
    row.append(op, dv, ps); c.append(row); W.append(c);
    const fc = card('Cây thư mục', 'wide'), fhd = $('div', 'sb-row sb-fhd'), fst = $('span', 'sb-fst'), fl = $('div', 'sb-folders');
    const rs = $('button', 'sb-btn ghost sm', '🔄 Quét lại thư mục trên máy'); rs.type = 'button';
    fhd.append(fst, rs); fc.append(fhd, fl); W.append(fc);
    const base0 = () => (S.dir || '').replace(/[\\/]+$/, ''), go = p => S.dir ? openPath(base0() + '\\' + p) : toast('Nhập thư mục gốc ở trên trước');
    const draw = () => {
      fl.textContent = ''; const sc = S.fscan && S.fscan.dir === base0() ? S.fscan.t : null, T = mergeTree(sc);
      T.forEach(([f, subs, st]) => { const box = $('div', 'sb-fgrp' + (st === 'miss' ? ' miss' : '')), b = $('button', 'sb-fold'); b.type = 'button'; b.append($('span', '', '📁'), $('b', '', /^\d\d_/.test(f) ? f.slice(0, 2) : '＋'), $('small', '', fNice(/^\d\d_/.test(f) ? f : '00_' + f)));
        if (st === 'new') b.append($('i', 'sb-fnew', 'mới')); if (st === 'miss') b.append($('i', 'sb-fmiss', 'chưa có'));
        b.title = S.dir ? base0() + '\\' + f : 'Nhập thư mục gốc để mở'; b.addEventListener('click', () => go(f)); box.append(b);
        if (subs.length) { const ul = $('div', 'sb-fsub'); subs.forEach(([c, cs]) => { const x = $('button', 'sb-fsubi' + (cs === 'miss' ? ' miss' : '')); x.type = 'button'; const num = /^\d\d_/.test(c);
          x.append($('b', '', num ? c.slice(0, 2) : '•'), ' ' + fNice(num ? c : '00_' + c).replace(/^./, m => m.toUpperCase())); if (cs === 'new') x.append($('i', 'sb-fnew', 'mới'));
          x.title = S.dir ? base0() + '\\' + f + '\\' + c : 'Nhập thư mục gốc để mở'; x.addEventListener('click', () => go(f + '\\' + c)); ul.append(x); }); box.append(ul); }
        fl.append(box); });
      fst.textContent = !S.dir ? 'Nhập thư mục gốc để HaoHao đọc thư mục trên máy' : sc ? '✓ Đã khớp với máy lúc ' + new Date(S.fscan.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) + ' – thư mục anh thêm trên máy sẽ tự hiện ở đây' : 'Đang hiện cây chuẩn – chưa đọc được thư mục trên máy';
    };
    const scan = async manual => {
      if (!S.dir || RO) { draw(); return; }
      if (!(await fileOk())) { draw(); if (manual) openPath(S.dir); return; }
      fst.textContent = '⏳ Đang đọc thư mục trên máy…';
      const t = await scanDir(base0());
      if (!t) { draw(); fst.textContent = '⚠ Không đọc được thư mục – kiểm tra lại đường dẫn'; return; }
      const v = { dir: base0(), t }, same = S.fscan && S.fscan.dir === v.dir && JSON.stringify(S.fscan.t) === JSON.stringify(t);
      S.fscan = { ...v, at: Date.now() }; if (!same) save(); draw(); if (manual) toast('🔄 Đã cập nhật cây thư mục theo máy');
    };
    rs.addEventListener('click', () => scan(true));
    draw(); scan(false);
    if (!file.hooked) { file.hooked = true; window.addEventListener('focus', () => { const h = document.querySelector('.sb-fhd'); if (h && h.isConnected) h.querySelector('button').dispatchEvent(new CustomEvent('sb-rescan')); }); }
    rs.addEventListener('sb-rescan', () => scan(false));
    sec(W, '📌 Tài liệu hay dùng', 'Hợp đồng, bản vẽ, dự toán… – dán đường dẫn file hoặc link');
    W.append(table(S.docs, [{ k: 't', lb: 'Tên tài liệu', t: 'text', ph: 'Bản vẽ kết cấu rev2', rr: false }, { k: 'f', lb: 'Thư mục', t: 'sel', o: [['', '—'], ...mergeTree(S.fscan && S.fscan.t).flatMap(([k, v]) => [[k, k], ...v.map(([c]) => [k + '\\' + c, '   └ ' + c])]), ...[...new Set((S.docs || []).map(d => d.f))].filter(f => f && !mergeTree(S.fscan && S.fscan.t).some(([k, v]) => f === k || v.some(([c]) => f === k + '\\' + c))).map(f => [f, f + ' (cũ)'])], w: '22%' },
      { k: 'p', lb: 'Đường dẫn / link', t: 'text', ph: 'D:\\…\\ban-ve.pdf hoặc https://…', rr: false }, { k: 'op', lb: '', t: 'calc', w: '44px', f: x => { const b = $('button', 'sb-open', '↗'); b.type = 'button'; b.title = 'Mở'; b.addEventListener('click', () => x.p ? openPath(/\.[a-z0-9]{2,5}$/i.test(x.p) && !/^https?:/i.test(x.p) ? x.p.replace(/[\\/][^\\/]*$/, '') : x.p) : toast('Chưa có đường dẫn')); return b; } }],
    { list: S.docs, add: () => ({ id: uid(), t: '', f: '', p: '' }), addLb: '＋ Thêm tài liệu' }));
  }

  // ---------- 📑 V1.3.1: BÁO CÁO TUẦN / THÁNG ----------
  // Mỗi ngày mở trang → ghi 1 mốc tiến độ (S.hist: { d, kh, tt }) để báo cáo biết đầu kỳ – cuối kỳ đạt bao nhiêu.
  function snapHist(S) {
    if (RO) return; const d = today(), pr = progress(S); S.hist = Array.isArray(S.hist) ? S.hist : [];
    const last = S.hist[S.hist.length - 1];
    if (last && last.d === d) { if (last.kh === pr.kh && last.tt === pr.tt) return; last.kh = pr.kh; last.tt = pr.tt; }
    else S.hist.push({ id: d, d, kh: pr.kh, tt: pr.tt });
    if (S.hist.length > 800) S.hist.splice(0, S.hist.length - 800);
    saveSoon();
  }
  const histAt = (S, d) => { const H = (S.hist || []).filter(h => h.d <= d); return H.length ? H[H.length - 1] : null; };
  let rp = { kind: 'd', off: 0 }, rpEdit = false, rpDay = '';
  // V1.3.6: báo cáo CHỈNH TAY – sửa thẳng trên bản báo cáo rồi lưu theo kỳ (S.reports[key].html). Lọc bỏ mã lạ trước khi lưu / hiện.
  function cleanHtml(h) {
    const d = new DOMParser().parseFromString('<div>' + String(h || '') + '</div>', 'text/html'), root0 = d.body.firstChild;
    root0.querySelectorAll('script,style,iframe,object,embed,link,meta,form,input,button,select,textarea').forEach(e => e.remove());
    root0.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => { if (/^on/i.test(a.name) || (/^(href|src|xlink:href)$/i.test(a.name) && /^\s*javascript:/i.test(a.value)) || a.name === 'contenteditable') e.removeAttribute(a.name); }));
    return [...root0.childNodes];
  }
  function period(kind, off) {
    const t = new Date(today() + 'T00:00');
    if (kind === 'w') { const dow = (t.getDay() + 6) % 7; t.setDate(t.getDate() - dow + off * 7); const a = ymd(t); return { a, b: addD(a, 6), key: 'W' + a, label: 'Tuần ' + a.slice(8, 10) + '/' + a.slice(5, 7) + (a.slice(0, 4) !== addD(a, 6).slice(0, 4) ? '/' + a.slice(0, 4) : '') + ' – ' + fdFull(addD(a, 6)), next: { a: addD(a, 7), b: addD(a, 13) } }; }
    const m = new Date(t.getFullYear(), t.getMonth() + off, 1), a = ymd(m), e = new Date(m.getFullYear(), m.getMonth() + 1, 0), b = ymd(e), n2 = new Date(m.getFullYear(), m.getMonth() + 2, 0);
    return { a, b, key: 'M' + a.slice(0, 7), label: 'Tháng ' + (m.getMonth() + 1) + '/' + m.getFullYear(), next: { a: addD(b, 1), b: ymd(n2) } };
  }
  const inP = (d, P) => d && d >= P.a && d <= P.b;
  function repData(S, P) {
    const d0 = addD(P.a, -1), dEnd = P.b < today() ? P.b : today();
    const h0 = histAt(S, d0), h1 = P.b < today() ? histAt(S, P.b) : null, prNow = progress(S, dEnd);
    const startKh = h0 ? h0.kh : progress(S, d0).kh, startTt = h0 ? h0.tt : null, endKh = h1 ? h1.kh : prNow.kh, endTt = h1 ? h1.tt : prNow.tt;
    const logs = S.logs.filter(l => inP(l.d, P)).sort((a, b) => a.d < b.d ? -1 : 1);
    const crewT = S.teams.map(t => ({ t, n: logs.reduce((a, l) => a + num((l.crew || {})[t.id]), 0) })).filter(x => x.n);
    const other = logs.reduce((a, l) => a + num(l.other), 0), cong = crewT.reduce((a, x) => a + x.n, 0) + other;
    const rain = logs.filter(l => /Mưa|Nghỉ/.test(l.wx || '')).length;
    const done = S.tasks.filter(t => t.st === 'done' && inP(t.doneAt, P)), added = S.tasks.filter(t => inP(t.at, P));
    const late = S.tasks.filter(t => t.st !== 'done' && t.due && t.due <= P.b && t.due < today());
    const nextT = S.tasks.filter(t => t.st !== 'done' && t.due && t.due >= P.next.a && t.due <= P.next.b).sort((a, b) => a.due < b.due ? -1 : 1);
    const costs = S.costs.filter(c => inP(c.d, P)), inc = S.incomes.filter(x => inP(x.d, P));
    const cSum = costs.reduce((a, c) => a + num(c.amt), 0), iSum = inc.reduce((a, x) => a + num(x.amt), 0);
    const byCat = new Map(); costs.forEach(c => { const n = (S.budget.find(b => b.id === c.cat) || {}).name || 'Khác'; byCat.set(n, (byCat.get(n) || 0) + num(c.amt)); });
    const cAll = S.costs.filter(c => c.d && c.d <= P.b).reduce((a, c) => a + num(c.amt), 0), iAll = S.incomes.filter(x => x.d && x.d <= P.b).reduce((a, x) => a + num(x.amt), 0);
    const debt = S.costs.filter(c => !c.paid).reduce((a, c) => a + num(c.amt), 0), B = S.budget.reduce((a, b) => a + num(b.est), 0);
    const stock = S.stock.filter(x => inP(x.d, P)), stIn = new Map(), stOut = new Map();
    stock.forEach(x => { const k = (x.name || '?') + '|' + (x.unit || ''), M = x.io === 'out' ? stOut : stIn; M.set(k, (M.get(k) || 0) + num(x.qty)); });
    const matNext = S.mats.filter(m => m.st !== 've' && m.need && m.need <= P.next.b).sort((a, b) => a.need < b.need ? -1 : 1);
    const isNew = S.issues.filter(x => inP(x.d, P)), isClosed = S.issues.filter(x => x.st === 'dong' && inP(x.closed, P)), isOpen = S.issues.filter(x => x.st !== 'dong');
    const items = S.plan.filter(p => p.s && p.e && p.s <= P.b && p.e >= P.a);
    const klItems = S.plan.filter(p => p.s && p.e && p.s <= P.b && !(p.nobg && num(p.pct) < 100));   // V2.2.63: hạng mục chưa bàn giao MB không liệt kê ở mục 2 – ghi theo tầng ở mục 4   // V2.2.12: bảng Khối lượng – mọi hạng mục đã bắt đầu tới cuối kỳ (kể cả đã xong) để theo dõi
    const photos = logs.reduce((a, l) => a + ((l.photos || []).length || num(l.pc)), 0);
    return { P, klItems, startKh, startTt, endKh, endTt, logs, crewT, other, cong, rain, done, added, late, nextT, costs, inc, cSum, iSum, byCat, cAll, iAll, debt, B, stIn, stOut, matNext, isNew, isClosed, isOpen, items, photos };
  }
  // V2.1.5: báo cáo – 1. NHÂN LỰC theo ngày trong kỳ (lấy từ Quân số / Nhật ký) · 2. KHỐI LƯỢNG THỰC HIỆN theo tiến độ (% hoàn thành kế hoạch)
  function repQS(S, P) {
    const D = []; for (let x = P.a; x <= P.b; x = addD(x, 1)) D.push(x);
    const LG = D.map(x => S.logs.find(l => l.d === x) || null);
    const rows = [{ nm: 'Ban chỉ huy', g: 1, v: LG.map(L => L ? bchOf(L) : 0) }, ...S.teams.map(tm => ({ nm: teamName(tm), job: tm.scope || '', v: LG.map(L => L ? num((L.crew || {})[tm.id]) : 0) })),
      ...dwOf(S).map(x => ({ nm: x.name || 'Công nhật', job: x.job || '', v: LG.map(L => L ? dwVal(L, x) : 0) }))].map(r => ({ ...r, t: r.v.reduce((a, n) => a + n, 0) })).filter(r => r.g || r.t);
    const dayT = D.map((_, i) => rows.reduce((a, r) => a + r.v[i], 0)), tot = dayT.reduce((a, n) => a + n, 0), nd = dayT.filter(Boolean).length;
    return { D, rows, dayT, tot, nd, avg: nd ? Math.round(tot / nd) : 0 };
  }
  const repKL = (p, dE) => { const kh = planPct(p, dE), tt = Math.min(100, num(p.pct)); return { kh, tt, ht: kh ? Math.round(tt / kh * 100) : (tt ? 100 : null) }; };   // ht = % hoàn thành kế hoạch
  // V1.3.4: báo cáo dành cho LÃNH ĐẠO – chỉ thông tin chính, không kèm nhật ký chi tiết
  const ord3 = { cao: 0, tb: 1, thap: 2 };
  function repLead(S, R) {
    const P = R.P, dE = P.b < today() ? P.b : today();
    const slow = R.items.filter(p => !p.nobg && lagDays(p, dE) >= 1).sort((a, b) => lagDays(b, dE) - lagDays(a, dE));
    const maxLag = slow.length ? lagDays(slow[0], dE) : 0;
    const verdict = R.endTt + 5 < R.endKh || maxLag >= 3 ? 'CHẬM' : maxLag >= 1 ? 'chậm nhẹ' : 'đúng kế hoạch';
    const done = R.done.slice().sort((a, b) => (ord3[a.pri] ?? 1) - (ord3[b.pri] ?? 1));
    const late = R.late.slice().sort((a, b) => (ord3[a.pri] ?? 1) - (ord3[b.pri] ?? 1) || (a.due < b.due ? -1 : 1));
    const needs = R.isOpen.slice().sort((a, b) => (b.st === 'cd') - (a.st === 'cd') || ((a.due || '9') < (b.due || '9') ? -1 : 1));
    return { slow, maxLag, verdict, done, late, needs };
  }
  function repText(S, R, note, add, hide) {
    const P = R.P, X = repLead(S, R), dE = P.b < today() ? P.b : today(), L = [];
    const hid = (k, key) => ((hide || {})[k] || []).includes(key);   // V1.5.3: dòng anh đã ✕ trong báo cáo kỳ này thì không chép
    const S4 = { slow: p => '📅 Hạng mục ' + plab(p) + ' chậm ' + lagDays(p, dE) + ' ngày', need: x => (x.st === 'cd' ? '🖊 Chờ duyệt: ' : '⚠️ ') + (x.t || '').split('\n')[0], late: t => (t.pri === 'cao' ? '🔴 ' : '❗ ') + t.t };
    const ad = k => ((add || {})[k] || []).filter(t => t.trim()).forEach(t => L.push((/^\s{2}/.test(t) ? '   – ' : '• ') + t.trim()));
    L.push('📑 BÁO CÁO ' + P.label.toUpperCase(), '🏗️ ' + (S.code ? S.code + ' · ' : '') + S.name, '');
    { const Q = repQS(S, P); L.push('1. NHÂN LỰC (' + Q.nd + ' ngày có quân số · TB ' + Q.avg + ' người/ngày · tổng ' + Q.tot + ' công)');   // V2.1.5
      Q.rows.forEach(r => L.push('• ' + r.nm + (r.job ? ' (' + r.job + ')' : '') + ': ' + r.t + ' công'));
      if (rp.kind === 'w') L.push('• Theo ngày: ' + Q.D.map((x, i) => dowLb(x) + ' ' + (Q.dayT[i] || '–')).join(' · ')); }
    ad('s1');
    L.push('', '2. KHỐI LƯỢNG THỰC HIỆN (theo tiến độ) – tổng: thực tế ' + R.endTt + '% / KH ' + R.endKh + '%');
    R.klItems.filter(p => !hid('s2', plab(p))).forEach(p => { const k = repKL(p, dE); L.push('• ' + plab(p) + ': ' + k.tt + '% / KH ' + k.kh + '%' + (String(p.why || '').trim() ? ' (' + String(p.why).trim() + ')' : '')); }); ad('s2');
    L.push('', '3. CÔNG VIỆC THI CÔNG TRONG ' + (rp.kind === 'w' ? 'TUẦN' : 'THÁNG'));   // V2.2.14
    [['a) Hiện trường', X.done.filter(t => catOf(t) === 'ht'), 's3'], ['b) Hồ sơ', [], 's3b'], ['c) Nghiệm thu', [], 's3c']].forEach(([lb, T, kk]) => { L.push(lb);   // V2.2.15
      const n0 = L.length; T.filter(t => !hid('s3', '✓ ' + t.t)).slice(0, 8).forEach(t => L.push('• ' + t.t)); if (T.length > 8) L.push('• … và ' + (T.length - 8) + ' việc khác');
      if (kk === 's3b') subAppr(S, P).filter(o => !hid('s3a', o.key)).forEach(o => L.push('• ' + o.txt));
      if (kk === 's3c') qaWeek(S, P).filter(o => !hid('s3n', o.key)).forEach(o => L.push('• ' + o.txt));   // V2.2.27   // V2.2.21
      ad(kk); if (L.length === n0) L.push('• Không'); });
    L.push('', '4. VƯỚNG MẮC VÀ ĐỀ XUẤT');   // V2.2.16
    { const F = nbFloors(S); if (F.length) L.push('• ⚠ Chưa bàn giao mặt bằng: ' + F.join(', ')); }   // V2.2.63
    X.slow.filter(p => lagDays(p, dE) >= 3 && !hid('s4', S4.slow(p))).forEach(p => L.push('• Hạng mục ' + plab(p) + ' chậm ' + lagDays(p, dE) + ' ngày' + (String(p.why || '').trim() ? ' – lý do: ' + String(p.why).trim() : '')));
    X.needs.slice(0, 6).filter(x => !hid('s4', S4.need(x))).slice(0, 5).forEach(x => L.push('• ' + (x.st === 'cd' ? '[Chờ duyệt] ' : '') + (x.t || '').split('\n')[0] + ' – ' + (x.who || 'chưa giao') + (x.due ? ', hạn ' + fd(x.due) : '')));
    X.late.slice(0, 5).filter(t => !hid('s4', S4.late(t))).slice(0, 4).forEach(t => L.push('• ' + (t.pri === 'cao' ? '🔴 ' : '') + '[' + catName(catOf(t)) + '] ' + t.t + ' – trễ ' + days(t.due, today()) + ' ngày')); ad('s4');
    L.push('', '5. KẾ HOẠCH ' + (rp.kind === 'w' ? 'TUẦN' : 'THÁNG') + ' TỚI');
    R.nextT.slice().sort((a, b) => (ord3[a.pri] ?? 1) - (ord3[b.pri] ?? 1)).slice(0, 8).filter(t => !hid('s5', (t.pri === 'cao' ? '🔴 ' : '') + t.t)).slice(0, 6).forEach(t => L.push('• ' + t.t + ' – ' + fd(t.due))); ad('s5');
    // V2.2.16: bỏ mục 6 Đề xuất CHT – đề xuất ghi vào mục 4 Vướng mắc và đề xuất
    return L.join('\n').replace(/\n{3,}/g, '\n\n');
  }
  // V1.5.11: 📋 BÁO CÁO NGÀY (trước nằm ở tab Nhật ký) – thời tiết · A. Nhân lực (từ Quân số) · B–F gõ thẳng · xem & sửa & chép Zalo
  function dayView(W, S) {
    const d = today(); if (!rpDay || rpDay > d) rpDay = d;
    const h = sec(W, '📑 Báo cáo', 'Ngày: thời tiết, nhân lực, công việc, nghiệm thu, vướng mắc · Tuần / Tháng: tự tổng hợp'); h.classList.add('sb-noprint');
    const bar = $('div', 'sb-rpbar sb-noprint');
    bar.append(chips([['d', 'Ngày'], ['w', 'Tuần'], ['m', 'Tháng']], 'd', v => { rp = { kind: v, off: 0 }; rpEdit = false; render(true); }));
    const nav = $('div', 'sb-row'), pv = $('button', 'sb-btn ghost sm', '‹'), nx = $('button', 'sb-btn ghost sm', '›'), di = $('input', 'sb-in'); pv.type = nx.type = 'button'; di.type = 'date'; di.value = rpDay; di.max = d;
    pv.setAttribute('aria-label', 'Ngày trước'); nx.setAttribute('aria-label', 'Ngày sau'); di.setAttribute('aria-label', 'Chọn ngày báo cáo');
    pv.addEventListener('click', () => { rpDay = addD(rpDay, -1); render(true); }); nx.addEventListener('click', () => { if (rpDay < d) { rpDay = addD(rpDay, 1); render(true); } }); di.addEventListener('change', () => { if (di.value) { rpDay = di.value; render(true); } });
    nav.append(pv, di, nx); if (rpDay !== d) { const cur = $('button', 'sb-btn ghost sm', 'Hôm nay'); cur.type = 'button'; cur.addEventListener('click', () => { rpDay = d; render(true); }); nav.append(cur); }
    const act = $('div', 'sb-row'), cp = $('button', 'sb-btn sm', '📋 Xem & chép gửi Zalo'); cp.type = 'button'; act.append(cp);
    bar.append(nav, act); W.append(bar);
    const L0 = S.logs.find(l => l.d === rpDay), L = L0 || { id: uid(), d: rpDay, wx: WX[0], crew: {}, other: 0, work: '', qa: '', mat: '', issue: '', next: '', photos: [] };
    const ensure = () => { if (!S.logs.includes(L)) S.logs.push(L); };
    cp.addEventListener('click', () => { ensure(); save(); repDlg(S, L); });
    const doc = $('article', 'sb-rp sb-rpday'), hd = $('header', 'sb-rph');
    const nm = String(S.name || '').trim();
    hd.append(rpLogo(), $('div', 'sb-rpk', 'BÁO CÁO CÔNG VIỆC NGÀY ' + fdFull(rpDay)), $('h1', '', /^dự án/i.test(nm) ? nm : 'Dự án ' + nm));
    doc.append(hd);
    const wx = field(L, { k: 'wx', lb: 'Thời tiết', t: 'sel', o: WX.map(w => [w, w]) }); wx.addEventListener('change', ensure);
    const wr = $('div', 'sb-row sb-wx'); wr.append($('b', '', 'Thời tiết:'), wx); doc.append(wr);
    // A. Nhân lực từ bảng Quân số
    const Q = dayQS(S, rpDay, L0), qa = $('section', 'sb-rps'); qa.append($('h2', '', 'A. Nhân lực: ' + Q.T + ' người'));
    const ul = $('ul', 'sb-list'); qsZalo(S, rpDay, Q).split('\n').slice(1).forEach(t => ul.append($('li', /^–/.test(t) ? 'sub' : '', t))); qa.append(ul);
    if (!Q.done) qa.append($('div', 'sb-note', 'Chưa điểm danh ngày này – đang hiện số ngày gần nhất.'));
    if (!RO) { const go = $('button', 'sb-btn ghost sm sb-noprint', '👷 Sửa quân số ngày này'); go.type = 'button'; go.addEventListener('click', () => { rollD = rpDay; tab = 'crew'; render(true); }); qa.append(go); }
    doc.append(qa);
    { const c = $('section', 'sb-rps'); c.append($('h2', '', 'B. Công việc thi công'), workList(S, L, ensure)); doc.append(c); }
    [['qa', 'C. Nghiệm thu', '＋ Gõ việc nghiệm thu rồi Enter… (vd: Lấy mẫu 2 mỏ đất mới, đã gửi request)'], ['issue', 'D. Vướng mắc & đề xuất', '＋ Gõ vướng mắc / đề xuất rồi Enter…']].forEach(([k, lb, ph]) => {
      const c = $('section', 'sb-rps'); c.append($('h2', '', lb), k === 'qa' ? lineList(S, L, ensure, k, null, ph, '', () => autoQa(S, L.d), 'Hồ sơ QA/QC') : lineList(S, L, ensure, k, null, ph)); doc.append(c);   // V2.1.7: QA/QC chỉ gợi ý · V2.1.8: sửa lỗi mất mục C, D
    });
    if (L.rep) doc.append($('div', 'sb-note sb-noprint', '✏️ Ngày này có bản báo cáo đã sửa tay – bấm “📋 Xem & chép gửi Zalo” để xem.'));
    W.append(doc);
  }
  function report(W, S) {
    if (rp.kind === 'd') return dayView(W, S);
    const P = period(rp.kind, rp.off), R = repData(S, P); if (rp.kind === 'w') P.label = wkLabel(S, P.a, P.b);   // V2.2.20: Tuần 3 (16/11 – 22/11/2026)
    S.reports = S.reports && typeof S.reports === 'object' && !Array.isArray(S.reports) ? S.reports : {};
    const N = S.reports[P.key] = S.reports[P.key] || { note: '' };
    const h = sec(W, '📑 Báo cáo ' + (rp.kind === 'w' ? 'tuần' : 'tháng'), 'Tự tổng hợp từ nhật ký, công việc, vật tư, chi phí, vấn đề');
    h.classList.add('sb-noprint');
    const bar = $('div', 'sb-rpbar sb-noprint');
    bar.append(chips([['d', 'Ngày'], ['w', 'Tuần'], ['m', 'Tháng']], rp.kind, v => { rp = { kind: v, off: 0 }; rpEdit = false; render(true); }));
    const nav = $('div', 'sb-row'), pv = $('button', 'sb-btn ghost sm', '‹'), nx = $('button', 'sb-btn ghost sm', '›'), cur = $('button', 'sb-btn ghost sm', rp.kind === 'w' ? 'Tuần này' : 'Tháng này');
    [pv, nx, cur].forEach(b => b.type = 'button'); pv.setAttribute('aria-label', 'Kỳ trước'); nx.setAttribute('aria-label', 'Kỳ sau');
    pv.addEventListener('click', () => { rp.off--; rpEdit = false; render(true); }); nx.addEventListener('click', () => { rp.off++; rpEdit = false; render(true); }); cur.addEventListener('click', () => { rp.off = 0; rpEdit = false; render(true); });
    nav.append(pv, $('b', 'sb-rplabel', P.label), nx); if (rp.off) nav.append(cur);
    const act = $('div', 'sb-row'), cp = $('button', 'sb-btn sm', '📋 Chép gửi Zalo'), pr = $('button', 'sb-btn ghost sm', '🖨 In / Lưu PDF');
    cp.type = pr.type = 'button';
    cp.addEventListener('click', async () => { const lv = root.querySelector('article.sb-rp'); const t = rpMode === 'tay' && N.html && lv ? lv.innerText : repText(S, R, N.note, N.add, N.hide); try { await navigator.clipboard.writeText(t); toast('📋 Đã chép báo cáo – dán vào Zalo'); } catch { dialog('📋 Báo cáo', b => { const ta = $('textarea', 'sb-in sb-ta'); ta.rows = 18; ta.value = t; b.append(ta); }, () => {}, 'Đóng'); } });
    pr.addEventListener('click', () => { document.body.classList.add('sb-printing'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('sb-printing'), 500); }, 50); });
    act.append(cp, pr);
    // V1.3.7: CHỈNH TAY = giữ nguyên các mục & số liệu tự động, chỉ THÊM Ý dưới từng mục (xuống dòng = gạch đầu dòng mới, Tab = ý con)
    const hasAdd = x => x && ((x.add && Object.values(x.add).some(v => Array.isArray(v) && v.some(t => String(t).trim()))) || (x.hide && Object.values(x.hide).some(v => Array.isArray(v) && v.length)));
    if (!N.s6m) { const ex = [...((N.add && N.add.s6) || []), ...(N.note && !(N.add && N.add.s6) ? String(N.note).split('\n') : [])].filter(t => String(t).trim()); if (ex.length) { N.add = N.add || {}; N.add.s4 = [...(N.add.s4 || []), ...ex]; } if (N.add) delete N.add.s6; N.s6m = 1; }   // V2.2.16: chuyển đề xuất cũ (mục 6) sang mục 4
    act.prepend(chips([['auto', '🤖 Tự động'], ['tay', '✏️ Chỉnh tay']], rpMode, v => { rpMode = v; hdEdit = ''; hdFresh = false; render(true); }));   // V2.2.6: 2 kiểu tách riêng
    const HD = hdTools(S, P.key, 'báo cáo ' + P.label, act, rpMode);   // ✍️ V2.0.3: sửa tay toàn bộ báo cáo
    if (!RO) hdSaved(S, rp.kind === 'w' ? 'W' : 'M', act, x => { for (let off = -260; off <= 52; off++) { if (period(rp.kind, off).key === (rp.kind === 'w' ? 'W' : 'M') + x) { rp = { kind: rp.kind, off }; hdEdit = ''; rpMode = 'tay'; render(true); return; } } });
    bar.append(nav, act); W.append(bar); HD.note(W);
    if (rpMode === 'auto' && 0) W.append($('div', 'sb-note sb-noprint', '✏️ Có ý bổ sung – lưu lúc ' + new Date(N.savedAt).toLocaleString('vi-VN') + '. Số liệu tự động vẫn cập nhật theo dữ liệu mới.'));
    if (P.a > today()) { W.append($('div', 'sb-emptybig', 'Kỳ này chưa tới.')); return; }

    const doc = $('article', 'sb-rp');
    const hd = $('header', 'sb-rph');
    hd.append(rpLogo(), $('div', 'sb-rpk', 'BÁO CÁO ' + (rp.kind === 'w' ? P.label : P.label + ' (' + fd(P.a) + ' – ' + fdFull(P.b) + ')').toUpperCase()), $('h1', '', S.name), $('div', 'sb-rpm', [S.code, S.owner ? 'CĐT: ' + S.owner : '', S.addr].filter(Boolean).join(' · ')));   // V2.2.28: thời gian lên tiêu đề, dòng dưới bỏ
    doc.append(hd);
    const k = $('div', 'sb-kpis');
    { const X0 = repLead(S, R); k.append(kpi('Tiến độ thực tế', R.endTt + '%', 'kế hoạch ' + R.endKh + '%', R.endTt + 5 < R.endKh || X0.maxLag >= 3 ? 'bad' : 'good'), kpi('Chậm nhất', X0.maxLag ? X0.maxLag + ' ngày' : '0', X0.slow.length ? X0.slow.length + ' hạng mục chậm' : 'không chậm', X0.maxLag >= 3 ? 'bad' : X0.maxLag ? 'warn' : 'good'),
      kpi('Việc hoàn thành', String(R.done.length), R.late.length ? R.late.length + ' quá hạn' : 'không quá hạn', R.late.length ? 'warn' : ''), kpi('Nhân lực TB', (R.logs.length ? Math.round(R.cong / R.logs.length) : 0) + ' người', R.logs.length + ' ngày thi công'), kpi('Chi trong kỳ', short(R.cSum), 'luỹ kế ' + short(R.cAll))); }
    let si = 0;   // V2.1.5: bỏ ô số liệu đầu báo cáo (anh Nhật)
 const S2 = (t, cls) => { const c = $('section', 'sb-rps ' + (cls || '')); c.dataset.k = 's' + (++si); c.append($('h2', '', t)); doc.append(c); return c; };
    const ul = (arr, f, empty) => { const u = $('ul', 'sb-list'); arr.forEach(x => { const li = $('li'); f(x, li); u.append(li); }); if (!arr.length) u.append($('li', 'sb-none', empty || 'Không có')); return u; };
    const X = repLead(S, R), dE = P.b < today() ? P.b : today();
    // 1 tình hình chung
    { const c = S2('1. Nhân lực'), Q = repQS(S, P);   // V2.1.5: bảng nhân lực trong kỳ (từ Quân số)
      c.append($('p', 'sb-p', Q.nd + ' ngày có quân số · bình quân ' + Q.avg + ' người/ngày · tổng ' + Q.tot + ' công'));
      const wk = rp.kind === 'w', bx = $('div', 'sb-tw'), t = $('table', 'sb-t sb-rpt'), hr = $('tr');
      hr.append($('th', 'n', 'STT'), $('th', '', 'Chức vụ / Tổ đội'), ...(wk ? Q.D.map(x => { const h = $('th', 'c'); h.append(DOW[new Date(x + 'T00:00').getDay()], $('br'), x.slice(8, 10) + '/' + x.slice(5, 7)); return h; }) : [$('th', 'c', 'Số ngày')]), $('th', 'r', 'Tổng công'));   // V2.1.6: bỏ cột TB/ngày
      const th = $('thead'); th.append(hr); t.append(th); const tb = $('tbody');
      Q.rows.forEach((r, i) => { const tr = $('tr'), nm = $('td', ''); nm.append($('span', '', r.nm)); if (r.job) nm.append($('small', 'sb-rpj', ' – ' + r.job));
        tr.append($('td', 'n', String(i + 1)), nm, ...(wk ? r.v.map(n => $('td', 'c', n ? String(n) : '')) : [$('td', 'c', String(r.v.filter(Boolean).length))]), $('td', 'r b', String(r.t))); tb.append(tr); });
      const fr = $('tr', 'sum'); fr.append($('td', 'n', ''), $('td', 'b', 'Cộng'), ...(wk ? Q.dayT.map(n => $('td', 'c b', n ? String(n) : '')) : [$('td', 'c b', String(Q.nd))]), $('td', 'r b', String(Q.tot))); tb.append(fr);
      t.append(tb); bx.append(t); c.append(bx); }
    if (0) { const c = S2('1. Tình hình chung'); const p = $('p', 'sb-rpsum');
      p.append('Tiến độ thực tế ', $('b', '', R.endTt + '%'), ' / kế hoạch ' + R.endKh + '% → ', $('b', X.verdict === 'CHẬM' ? 'bad' : X.verdict === 'chậm nhẹ' ? 'warnt' : 'goodt', X.verdict === 'đúng kế hoạch' ? 'đúng kế hoạch' : X.verdict + ' ' + X.maxLag + ' ngày'),
        (R.startTt != null ? ' (tăng ' + (R.endTt - R.startTt) + '% trong kỳ)' : '') + '. Thi công ' + R.logs.length + ' ngày, bình quân ' + (R.logs.length ? Math.round(R.cong / R.logs.length) : 0) + ' người/ngày' + (R.rain ? ', ' + R.rain + ' ngày mưa/nghỉ' : '') + '. Chi trong kỳ ' + short(R.cSum) + ', luỹ kế ' + short(R.cAll) + (R.B ? ' (' + Math.round(R.cAll / R.B * 100) + '% dự toán)' : '') + '.');
      c.append(p); }
    // 2 tiến độ hạng mục
    { const c = S2('2. Khối lượng thực hiện (theo tiến độ)');   // V2.1.5: % hoàn thành kế hoạch = thực tế / kế hoạch đến cuối kỳ
      const bx = $('div', 'sb-tw'), t = $('table', 'sb-t sb-rpt'), hr = $('tr'); hr.append($('th', 'n', 'STT'), $('th', '', 'Hạng mục'), $('th', 'c', 'Thời gian'), $('th', 'r', 'Kế hoạch %'), $('th', 'r', 'Thực hiện %'), $('th', '', 'Ghi chú'));   // V2.2.9: bỏ cột Đạt % KH
      const th = $('thead'); th.append(hr); t.append(th); const tb = $('tbody');
      R.klItems.forEach((p, i) => { const k = repKL(p, dE), tr = $('tr', k.tt >= 100 ? 'done' : '');
        tr.append($('td', 'n', String(i + 1)), $('td', '', plab(p)), $('td', 'c', fd(p.s) + ' – ' + fd(p.e)), $('td', 'r', k.kh + '%'), $('td', 'r b', k.tt + '%'), $('td', 'sb-rpj', String(p.why || '').trim())); tb.append(tr); });
      if (!R.klItems.length) { const tr = $('tr'), td = $('td', 'sb-none', 'Chưa có hạng mục nào bắt đầu'); td.colSpan = 6; tr.append(td); tb.append(tr); }
      else { const fr = $('tr', 'sum'); fr.append($('td', 'n', ''), $('td', 'b', 'Tổng tiến độ công trình'), $('td', 'c', ''), $('td', 'r b', R.endKh + '%'), $('td', 'r b', R.endTt + '%'), $('td', '', R.startTt != null ? 'tăng ' + (R.endTt - R.startTt) + '% trong kỳ' : '')); tb.append(fr); }
      t.append(tb); bx.append(t); c.append(bx); }
    // 3 kết quả chính – V2.2.64: 3.2 Hồ sơ không tự bỏ việc đã xong vào nữa (chỉ hồ sơ được duyệt trong kỳ + dòng anh tự thêm)
    { const c = S2('3. Công việc thi công trong ' + (rp.kind === 'w' ? 'tuần' : 'tháng'));   // V2.2.14: đổi tên mục 3
      [['ht', '3.1 Hiện trường', X.done.filter(t => catOf(t) === 'ht')], ['hs', '3.2 Hồ sơ', []], ['nt', '3.3 Nghiệm thu', []]].forEach(([sk, lb, T]) => {   // V2.2.27: thêm 3.3 Nghiệm thu
          // V2.2.15: chia Hiện trường / Hồ sơ (bộ phận Hiện trường = hiện trường, còn lại = hồ sơ)
        const sb = $('div', 'sb-rpsub'); sb.dataset.sub = sk; sb.append($('h3', 'sb-rph3', lb));
        sb.append(ul(T.slice(0, 10), (t, li) => li.append($('span', '', '✓ ' + t.t), catTag(t.cat)), 'Chưa ghi nhận')); if (T.length > 10) sb.append($('p', 'sb-p', '… và ' + (T.length - 10) + ' việc khác'));
        if (sk === 'hs' || sk === 'nt') { const HK = sk === 'hs' ? 's3a' : 's3n', AP = sk === 'hs' ? subAppr(S, P) : qaWeek(S, P), hk = () => (N.hide && N.hide[HK]) || [], ED = !RO && rpMode !== 'tay';   // V2.2.21: hồ sơ được duyệt trong kỳ – tự thêm, 👁 ẩn / hiện
          const vis = AP.filter(o => ED || !hk().includes(o.key));
          if (vis.length) { sb.querySelectorAll(':scope > ul.sb-list > li.sb-none').forEach(x => x.remove()); const u = sb.querySelector(':scope > ul.sb-list') || sb.appendChild($('ul', 'sb-list'));
            vis.forEach(o => { const li = $('li', 'sb-appr'), off = () => hk().includes(o.key); li.append($('span', '', '✓ ' + o.txt));   // V2.2.22: chỉ tới "A – Chấp thuận", không ghi ngày
              const paint = () => { li.classList.toggle('sb-off', off()); li.classList.toggle('sb-noprint', off()); };
              if (ED) { const e = $('button', 'sb-rpeye sb-noprint', ''); e.type = 'button'; const lbE = () => { e.textContent = off() ? '🙈' : '👁'; e.title = off() ? 'Đang ẩn – bấm để hiện lại trong báo cáo' : 'Ẩn dòng này khỏi báo cáo (không in, không chép Zalo)'; };
                e.addEventListener('click', () => { N.hide = N.hide || {}; const L0 = hk(); N.hide[HK] = off() ? L0.filter(k => k !== o.key) : [...L0, o.key]; N.savedAt = Date.now(); save(); paint(); lbE(); }); lbE(); li.append(e); }
              paint(); u.append(li); }); } }
        c.append(sb); }); }
    // 4 vướng mắc cần chỉ đạo
    { const c = S2('4. Vướng mắc và đề xuất');   // V2.2.17: màu thường như các mục khác
      const nbF = nbFloors(S), rows = [...(nbF.length ? [['⚠ Chưa bàn giao mặt bằng: ' + nbF.join(', '), nbF.length + ' tầng – chưa thi công được']] : []), ...X.slow.filter(p => lagDays(p, dE) >= 3).map(p => ['📅 Hạng mục ' + plab(p) + ' chậm ' + lagDays(p, dE) + ' ngày', String(p.why || '').trim() ? 'Lý do: ' + String(p.why).trim() : '']), ...X.needs.slice(0, 6).map(x => [(x.st === 'cd' ? '🖊 Chờ duyệt: ' : '⚠️ ') + (x.t || '').split('\n')[0], (x.who || 'chưa giao') + (x.due ? ' · hạn ' + fd(x.due) : '')]), ...X.late.slice(0, 5).map(t => [(t.pri === 'cao' ? '🔴 ' : '❗ ') + t.t, catName(catOf(t)) + ' · trễ ' + days(t.due, today()) + ' ngày'])];
      c.append(ul(rows, ([a, b], li) => li.append($('span', '', a), $('small', '', b)), 'Không có vướng mắc')); }
    // 5 kế hoạch kỳ tới
    { const c = S2('5. Kế hoạch ' + (rp.kind === 'w' ? (projWeek(S, P.next.a) ? 'tuần ' + projWeek(S, P.next.a) + ' tới' : 'tuần tới') : 'tháng tới') + ' (' + fd(P.next.a) + ' – ' + fd(P.next.b) + ')', 'sb-rpnext');   // V2.2.17: mục kế hoạch tới nổi bật
      c.append(ul(R.nextT.slice().sort((a, b) => (ord3[a.pri] ?? 1) - (ord3[b.pri] ?? 1)).slice(0, 8), (t, li) => li.append($('span', '', (t.pri === 'cao' ? '🔴 ' : '') + t.t), $('small', '', [t.who, fd(t.due)].filter(Boolean).join(' · '))), 'Chưa có việc nào hẹn trong kỳ tới'));
      if (R.matNext.length) c.append($('p', 'sb-p', '🧱 Vật tư cần chuẩn bị: ' + R.matNext.slice(0, 5).map(m => m.name + ' ' + (m.qty || '') + ' ' + (m.unit || '') + ' (' + fd(m.need) + ')').join(' · '))); }
    // ghi chú CHT
    const ft = rpFoot(); doc.append(ft);
    doc.querySelectorAll('.sb-rps').forEach(c => {
      const k = c.dataset.k, lines = (N.add && N.add[k]) || [];
      // V1.5.3: dòng tự điền xoá được – Chỉnh tay hiện ✕ (bấm lại ↺ để hiện), Lưu báo cáo thì dòng đã ✕ không còn trong báo cáo / In / Zalo của kỳ này
      const hidK = (N.hide && N.hide[k]) || [];
      c.querySelectorAll('ul.sb-list > li:not(.sb-none)').forEach(li => {
        const key = ((li.querySelector('span') || li).textContent || '').trim(); li.dataset.key = key;
        const off = hidK.includes(key);
        if (!rpEdit) { if (off) li.remove(); return; }
        li.classList.toggle('sb-hid', off);
        const x = $('button', 'sb-rpx', off ? '↺' : '✕'); x.type = 'button'; x.title = off ? 'Hiện lại dòng này' : 'Xoá dòng này khỏi báo cáo kỳ này';
        x.setAttribute('aria-label', (off ? 'Hiện lại: ' : 'Xoá khỏi báo cáo: ') + key);
        x.addEventListener('click', () => { const h = li.classList.toggle('sb-hid'); x.textContent = h ? '↺' : '✕'; x.title = h ? 'Hiện lại dòng này' : 'Xoá dòng này khỏi báo cáo kỳ này'; });
        li.append(x);
      });
      if (!rpEdit) { const u = c.querySelector('ul.sb-list'); if (u && !u.querySelector('li')) u.append($('li', 'sb-none', 'Không có')); }
      if (rpEdit) {
        const u = $('ul', 'sb-rpadd'); u.dataset.k = k; u.contentEditable = 'true'; u.spellcheck = false; u.setAttribute('aria-label', 'Thêm ý cho mục ' + c.querySelector('h2').textContent);
        (lines.length ? lines : ['']).forEach(t => { const li = $('li', /^\s{2}/.test(t) ? 'sub' : '', t.trim()); if (!t.trim()) li.append(document.createElement('br')); u.append(li); });
        u.addEventListener('keydown', e => {
          if (e.key !== 'Tab') return; e.preventDefault();
          const sel = getSelection(), n = sel.anchorNode, li = n && (n.nodeType === 1 ? n : n.parentElement).closest('li'); if (li && u.contains(li)) li.classList.toggle('sub', !e.shiftKey);
        });
        u.addEventListener('paste', e => { e.preventDefault(); const t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, t); });
        u.addEventListener('input', () => { if (!u.querySelector('li')) { const li = $('li'); li.append(document.createElement('br')); u.append(li); } });
        c.append(u);
      } else if (!RO && rpMode !== 'tay' && ['s3', 's4', 's5', 's6'].includes(k)) {   // V2.2.5: mục 3–6 nhập kiểu todo list – gõ rồi Enter, sửa / ✕ xoá, tự lưu theo kỳ (N.add) · V2.2.15: mục 3 có 2 ô (Hiện trường s3, Hồ sơ s3b)
        const todoOn = (kk, host, ph, sugFn) => { let L = ((N.add && N.add[kk]) || []).filter(t => String(t).trim()).map(t => String(t));   // V2.2.25: sugFn = 💡 gợi ý bấm để thêm
        const w = $('div', 'sb-wl sb-rptodo');
        const commit = () => { N.add = N.add || {}; N.add[kk] = L.filter(t => t.trim()); N.savedAt = Date.now(); save(); };
        const draw = fi => { w.textContent = ''; const u = $('ol', 'sb-wli');
          L.forEach((t, i) => { const li = $('li', /^\s{2}/.test(t) ? 'sub' : ''), inp = $('input', 'sb-in'); inp.value = t.trim(); inp.setAttribute('aria-label', 'Dòng ' + (i + 1));
            inp.addEventListener('change', () => { const v = inp.value.trim(); if (v) L[i] = (/^\s{2}/.test(t) ? '  ' : '') + v; else L.splice(i, 1); commit(); draw(); });
            inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const v = inp.value.trim(); if (v) L[i] = v; L.splice(i + 1, 0, ''); draw(i + 1); } });
            const x = $('button', 'sb-rpx sb-noprint', '✕'); x.type = 'button'; x.title = 'Xoá dòng này'; x.setAttribute('aria-label', 'Xoá: ' + t.trim()); x.addEventListener('click', () => { L.splice(i, 1); commit(); draw(); });
            li.append(inp, x); u.append(li); });
          const nl = $('li', 'sb-wnew sb-noprint'), ni = $('input', 'sb-in'); ni.placeholder = ph; ni.setAttribute('aria-label', ph.replace(/^＋\s*/, ''));
          const addIt = () => { const v = ni.value.trim(); ni.value = ''; if (!v) return; L.push(v); commit(); draw('new'); };
          ni.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addIt(); } }); ni.addEventListener('change', addIt); nl.append(ni); u.append(nl);
          w.append(u); host.querySelectorAll(':scope > ul.sb-list > li.sb-none').forEach(x => { x.hidden = L.some(t => t.trim()); });
          if (sugFn) { const have = new Set(L.map(t => t.trim().toLowerCase())), sg = sugFn().filter(t => t && !have.has(t.trim().toLowerCase()));
            if (sg.length) { const r = $('div', 'sb-sug sb-noprint'); r.append($('span', 'sb-sugl', '💡 Gợi ý theo tiến độ tuần này:')); sg.forEach(t => { const b = $('button', 'sb-sugb', '＋ ' + t); b.type = 'button'; b.title = 'Thêm vào 3.1 Hiện trường'; b.addEventListener('click', () => { L.push(t); commit(); draw(); }); r.append(b); }); w.append(r); } }
          if (fi != null) { const x = fi === 'new' ? ni : u.querySelectorAll('li:not(.sb-wnew) input')[fi]; if (x) x.focus(); } };
        draw(); host.append(w); };
        if (k === 's3' && c.querySelector('.sb-rpsub')) { todoOn('s3', c.querySelector('.sb-rpsub[data-sub="ht"]'), '＋ Gõ công việc hiện trường rồi Enter…', () => R.items.filter(p => num(p.pct) < 100 || p.e >= P.a).map(p => plab(p))); todoOn('s3b', c.querySelector('.sb-rpsub[data-sub="hs"]'), '＋ Gõ công việc hồ sơ rồi Enter…'); todoOn('s3c', c.querySelector('.sb-rpsub[data-sub="nt"]'), '＋ Gõ nghiệm thu rồi Enter…'); }
        else todoOn(k, c, { s3: '＋ Gõ công việc thi công rồi Enter…', s4: '＋ Gõ vướng mắc / đề xuất rồi Enter…', s5: '＋ Gõ việc tuần tới rồi Enter…', s6: '＋ Gõ đề xuất rồi Enter…' }[k]);
        if (k === 's6') c.querySelectorAll('.sb-none').forEach(x => x.remove());
      } else if (k === 's3' && c.querySelector('.sb-rpsub')) {   // V2.2.15: chỉ xem – dòng gõ thêm vào đúng phần Hiện trường / Hồ sơ
        [['s3', 'ht'], ['s3b', 'hs'], ['s3c', 'nt']].forEach(([kk, sk]) => { const ls = ((N.add && N.add[kk]) || []).filter(t => String(t).trim()); if (!ls.length) return; const sb = c.querySelector('.sb-rpsub[data-sub="' + sk + '"]');
          const u = $('ul', 'sb-rpaddv'); ls.forEach(t => u.append($('li', /^\s{2}/.test(t) ? 'sub' : '', String(t).trim()))); sb.append(u); sb.querySelectorAll('.sb-none').forEach(x => x.remove()); });
      } else if (lines.some(t => t.trim())) {
        const u = $('ul', 'sb-rpaddv'); lines.filter(t => t.trim()).forEach(t => u.append($('li', /^\s{2}/.test(t) ? 'sub' : '', t.trim()))); c.append(u);
        c.querySelectorAll('.sb-none').forEach(x => x.remove());
      }
    });
    HD.put(W, doc);
  }

  // ---------- 🏗️ V2.2.38: BÀN GIAO MẶT BẰNG CÁC TẦNG ----------
  //   ① Nhận từ thầu thô (KH = bắt đầu Marking) · ② Giao thầu MEP (KH = kết thúc Công tác xây trát) · ③ Nhận lại từ MEP (KH = bắt đầu Chống thấm)
  //   KH tự lấy từ 📅 Tiến độ, sửa tay được (xoá trắng = lấy lại theo tiến độ). Lưu ở S.mbs = [{ id, f: tên tầng, a1..a3: ngày thực tế, k1..k3: KH sửa tay, note }]
  const MBS = [['1', '① Nhận từ thầu thô', /marking/i, 's', 'min', 'bắt đầu Marking'], ['2', '② Giao thầu MEP', /công tác xây/i, 'e', 'max', 'KH ① + 8 ngày'], ['3', '③ Nhận lại từ MEP', /chống thấm/i, 's', 'min', 'KH ② + 4 ngày']];
  const MBADD = { 2: 8, 3: 4 };   // V2.2.42: ② = KH ① + 8 ngày · ③ = KH ② + 4 ngày (lấy theo KH đang dùng, kể cả KH sửa tay)
  const mbFloors = S => { const out = [], M = new Map();
    (S.plan || []).forEach(p => { const g = String(p.g || '').trim(); if (!g) return; MBS.forEach(([k, , re, f, m]) => { if (!re.test(p.t || '') || !p[f]) return; if (!M.has(g)) { M.set(g, {}); out.push(g); } const o = M.get(g), v = p[f]; if (!o[k] || (m === 'min' ? v < o[k] : v > o[k])) o[k] = v; }); });
    return out.map(f => ({ f, kh: M.get(f) })); };
  const mbRow = (S, f) => (S.mbs || []).find(r => r.f === f);
  const mbAuto = (x, r, k) => { if (k == 1) return x.kh[1] || ''; const p = mbKh(x, r, k - 1); return p ? addD(p, MBADD[k]) : ''; };
  const mbKh = (x, r, k) => mbAuto(x, r, k);   // V2.2.54: KH chỉ theo Tiến độ – không sửa tay (KH sửa tay cũ bỏ qua)
  const mbLate = S => { const d = today(), out = []; mbFloors(S).forEach(x => { const r = mbRow(S, x.f); MBS.forEach(([k, lb]) => { const kh = mbKh(x, r, k); if (kh && kh < d && !(r && r['a' + k])) out.push({ f: x.f, lb, n: days(kh, d) }); }); }); return out.sort((a, b) => b.n - a.n); };
  function mbView(W, S) {
    const RO = window.SB_RO || GL();   // V2.2.58: Bàn giao MB chỉ chủ công trình nhập – thành viên được chia sẻ chỉ xem
    const d = today(), F = mbFloors(S);
    sec(W, '🏗️ Bàn giao mặt bằng các tầng', 'Nhận từ thầu thô → giao thầu MEP → nhận lại từ MEP · KH lấy theo Tiến độ, so với ngày thực tế');
    if (!F.length) { W.append($('div', 'sb-note', 'Chưa có tầng nào trong 📅 Tiến độ. Nạp file tiến độ (có các mục Marking / Công tác xây trát / Chống thấm theo từng tầng) – danh sách tầng và ngày KH tự hiện ở đây.')); return; }
    const st = (kh, a) => { if (!kh) return ['', a ? '' : '–']; if (a) { const n = days(kh, a); return n > 0 ? ['bad', 'Chậm ' + n + ' ngày'] : n < 0 ? ['good', 'Sớm ' + (-n) + ' ngày'] : ['good', 'Đúng hạn']; }
      const n = days(kh, d); return n > 0 ? ['bad', 'Trễ ' + n + ' ngày'] : n >= -3 ? ['warn', n ? 'Còn ' + (-n) + ' ngày' : 'Hôm nay'] : ['', 'Chưa tới']; };
    const k = $('div', 'sb-kpis'); MBS.forEach(([kk, lb]) => { let done = 0, late = 0, slow = 0; F.forEach(x => { const r = mbRow(S, x.f), kh = mbKh(x, r, kk), a = r && r['a' + kk]; if (a) { done++; if (kh && a > kh) slow++; } else if (kh && kh < d) late++; });
      k.append(kpi(lb, done + '/' + F.length + ' tầng', late ? late + ' tầng trễ chưa làm' : slow ? slow + ' tầng làm chậm' : 'không trễ', late ? 'bad' : slow ? 'warn' : 'good')); }); { const nv = F.filter(x => (mbRow(S, x.f) || {}).vg).length; if (nv) k.append(kpi('⚠ Vướng mặt bằng', nv + ' tầng', F.filter(x => (mbRow(S, x.f) || {}).vg).map(x => x.f.replace(/^Tầng /, 'T')).join(', '), 'bad')); }   // V2.2.56
    W.append(k);
    const get = x => { let r = mbRow(S, x.f); if (!r) { r = { id: uid(), f: x.f }; S.mbs.push(r); } return r; };
    const box = $('div', 'sb-tw'), t = $('table', 'sb-t sb-mb'), th = $('thead'), h1 = $('tr'), h2 = $('tr');
    { const cg = $('colgroup'); ['32px', '10%', ...[0, 1, 2].flatMap(() => ['9%', '9%', '6.5%']), '62px', ''].forEach(w => { const c = $('col'); if (w) c.style.width = w; cg.append(c); }); t.append(cg); }   // V2.2.40: cột co theo khung – không kéo ngang
    const c0 = $('th', 'n', '#'), c1 = $('th', '', 'Tầng'); c0.rowSpan = c1.rowSpan = 2; h1.append(c0, c1);
    MBS.forEach(([, lb]) => { const c = $('th', 'sb-mbg', lb); c.colSpan = 3; h1.append(c); ['KH', 'Thực tế', 'So KH'].forEach((l, i) => h2.append($('th', i === 1 ? 'sb-mba' : i ? '' : 'sb-mbg', l))); });
    const cv = $('th', 'c sb-mbvh', '⚠ Vướng MB'), cn = $('th', '', 'Ghi chú / biên bản'); cv.rowSpan = cn.rowSpan = 2; cv.title = 'Tích khi tầng chưa giao / vướng mặt bằng → cả dòng hiện đỏ'; h1.append(cv, cn); th.append(h1, h2); t.append(th);
    const tb = $('tbody');
    F.forEach((x, i) => { const r = mbRow(S, x.f), tr = $('tr', r && r.vg ? 'sb-mbvg' : ''); tr.append($('td', 'n', String(i + 1)), $('td', 'sb-mbf', x.f));
      MBS.forEach(([kk, , , , , src]) => { const kh = mbKh(x, r, kk), a = (r && r['a' + kk]) || '', [tone, txt] = st(kh, a);
        const ki = $('span', 'sb-mbkh', kh ? kh.split('-').reverse().join('/') : '–');   // V2.2.55: dd/mm/yyyy đầy đủ như Tiến độ
        ki.title = kh ? 'KH theo 📅 Tiến độ (' + (kk == 1 ? 'bắt đầu Marking' : src) + ') – chỉ sửa được ở Tiến độ' : 'Tiến độ chưa có Marking cho tầng này';
        const ai = $('input', 'sb-in sb-mbd sb-mba' + (a ? ' on' : '')); ai.type = 'date'; ai.value = a; ai.setAttribute('aria-label', x.f + ' – ngày thực tế');
        if (RO) ai.readOnly = true; else {
          ai.addEventListener('change', () => { const R = get(x); if (ai.value) R['a' + kk] = ai.value; else delete R['a' + kk]; save(); setTimeout(() => render(true), 0); }); }
        const c1 = $('td', 'sb-mbg'), c2 = $('td', 'sb-mba'); c1.append(ki); c2.append(ai); tr.append(c1, c2, $('td', 'sb-mbs ' + tone, txt)); });
      const ni = $('input', 'sb-in'); ni.type = 'text'; ni.value = (r && r.note) || ''; ni.setAttribute('aria-label', x.f + ' – ghi chú'); if (!RO) ni.placeholder = 'số biên bản, lý do chậm…';
      if (RO) ni.readOnly = true; else ni.addEventListener('change', () => { const R = get(x); R.note = ni.value.trim(); save(); });
      const cV = $('td', 'c'), vg = $('input', 'sb-chk sb-mbvc'); vg.type = 'checkbox'; vg.checked = !!(r && r.vg); vg.setAttribute('aria-label', x.f + ' – chưa giao / vướng mặt bằng'); vg.title = 'Chưa giao / vướng mặt bằng';
      if (RO) vg.disabled = true; else vg.addEventListener('change', () => { const R = get(x); if (vg.checked) R.vg = true; else delete R.vg; save(); tr.classList.toggle('sb-mbvg', vg.checked); });   // V2.2.56: ⚠ chưa giao / vướng MB → dòng đỏ
      cV.append(vg); const cN = $('td'); cN.append(ni); tr.append(cV, cN); tb.append(tr); });
    t.append(tb); box.append(t); W.append(box);
    if (GL()) W.append($('div', 'sb-note', '🔒 Chỉ chủ công trình nhập ngày thực tế, vướng MB, ghi chú – anh/chị chỉ xem.'));
    W.append($('div', 'sb-note', 'Ngày KH: ① = bắt đầu Marking của từng tầng trong 📅 Tiến độ · ② = KH ① + 8 ngày · ③ = KH ② + 4 ngày. Ngày KH tự theo Tiến độ, không sửa ở đây. Mốc quá KH mà chưa có ngày thực tế hiện ở 🚨 Cảnh báo (Tổng quan).'));
  }

  // ---------- vẽ ----------
  const VIEWS = { dash, plan, task, kh: kehoach, log: report, crew, mat, cost, issue, rep: report, file, sd: shopdraw, qa: qaqc, info, cp: cpView, mb: mbView };   // V1.5.11: bỏ tab Nhật ký – báo cáo ngày ở tab Báo cáo
  let rendering = false;
  // 💼 V1.8.0: tab QUẢN LÝ CHI PHÍ – bảng tính KHTC (khtc.html) trong khung riêng nằm ngay dưới trang (không vẽ lại khi trang vẽ lại)
  //   Máy tính: đầy đủ (sửa ô, công thức, tải Excel). Điện thoại / bản xem: chỉ xem thẻ số liệu + bảng phân bổ (ảnh chụp S.khtc.snap).
  let cpF = null, cpSid = null, cpG = null, cpFitH = 0;
  const cpS = sid => data.sites.find(x => x.id === sid);
  const cpOf = S => { if (!S.khtc || typeof S.khtc !== 'object') S.khtc = {}; if (!S.khtc.edits || typeof S.khtc.edits !== 'object') S.khtc.edits = {}; return S.khtc; };
  window.SB_KHTC = {
    info: sid => { const S = cpS(sid); return S ? { code: S.code || '', name: S.name || '' } : null; },
    edits: sid => { const S = cpS(sid); return S && S.khtc && S.khtc.edits ? JSON.parse(JSON.stringify(S.khtc.edits)) : {}; },
    src: sid => { const S = cpS(sid); return S && S.khtc ? S.khtc.src || '' : ''; },
    set: (sid, k, e) => { const S = cpS(sid); if (!S || RO || WEB) return; const K = cpOf(S); if (e) K.edits[k] = { v: e.v, t: e.t || Date.now() }; else delete K.edits[k]; saveSoon(); },
    snap: (sid, x) => { const S = cpS(sid); if (!S || RO || WEB) return; const K = cpOf(S), o = JSON.stringify(K.snap ? { ...K.snap, at: 0 } : null); if (o === JSON.stringify({ ...x, at: 0 })) return; K.snap = { ...x, at: Date.now() }; saveSoon(); },
    file: (sid, f) => { const S = cpS(sid); if (!S || RO) return; const K = cpOf(S); K.src = f.src; K.fileAt = f.at; save(); },
    ro: WEB || RO,
    fit: (sid, h) => { if (!WEB || !cpF) return; cpFitH = h; cpSync(); },   // V1.8.8: web – khung cao bằng nội dung bảng tính
    api: async (m, sid, q, body) => {   // V1.8.7: file KHTC trên máy chủ (/sb/khtc)
      let tok = acct.token; if (WEB) { try { tok = (JSON.parse(localStorage.getItem('sbAuth')) || {}).token; } catch {} } if (!tok) return null;
      const r = await fetch(SB_API + '/sb/khtc?s=' + encodeURIComponent(sid) + (GUEST ? '&o=' + encodeURIComponent(GUEST.o) : '') + (q && q.meta ? '&meta=1' : ''), { method: m, headers: { authorization: 'Bearer ' + tok, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
      return r.json().catch(() => null);
    },
  };
  function cpSync() {
    const S = site(), show = ready && !root.hidden && S && tab === 'cp' && !RO;
    if (!show) { if (cpF) cpF.hidden = true; if (cpG) cpG.hidden = true; return; }
    if (!cpF) { cpF = document.createElement('iframe'); cpF.className = 'sb-cpf'; cpF.title = 'Quản lý chi phí'; document.body.append(cpF); }
    if (cpSid !== S.id) { cpSid = S.id; cpFitH = 0; cpF.src = (WEB ? '/ct/' : '') + 'khtc.html?s=' + encodeURIComponent(S.id); }
    const sl = root.querySelector('.sb-cpslot');   // V1.8.1: khung đặt đè đúng chỗ ô trống ngay dưới thanh tab (không bị đẩy xuống cuối trang)
    if (sl) { const r0 = sl.getBoundingClientRect(); let uh = 0; try { uh = +localStorage.getItem('hhCpH') || 0; } catch {}
      const h = WEB && cpFitH ? cpFitH : uh >= 400 ? uh : Math.max(480, window.innerHeight - (r0.top + window.scrollY) - 46); sl.style.height = h + 'px';   // V1.8.3: sát chân trang · V1.8.4: anh kéo mép dưới để cao hơn (nhớ theo máy)
      const r = sl.getBoundingClientRect(); Object.assign(cpF.style, { left: (r.left + window.scrollX) + 'px', top: (r.top + window.scrollY) + 'px', width: r.width + 'px', height: h + 'px' }); }
    cpF.hidden = false;
    if (!cpG) { cpG = $('div', 'sb-cpgrip', '⋯ kéo để đổi chiều cao ⋯'); cpG.title = 'Kéo lên / xuống để đổi chiều cao bảng · bấm đúp: về mặc định'; document.body.append(cpG);
      cpG.addEventListener('dblclick', () => { try { localStorage.removeItem('hhCpH'); } catch {} cpSync(); });
      cpG.addEventListener('pointerdown', e => { e.preventDefault(); const y0 = e.pageY, h0 = cpF.offsetHeight; cpF.style.pointerEvents = 'none'; cpG.setPointerCapture(e.pointerId);
        const mv = ev => { const h = Math.max(400, h0 + ev.pageY - y0); cpF.style.height = h + 'px'; const s2 = root.querySelector('.sb-cpslot'); if (s2) s2.style.height = h + 'px'; cpG.style.top = (cpF.offsetTop + h) + 'px'; };
        const up = ev => { cpG.removeEventListener('pointermove', mv); cpG.removeEventListener('pointerup', up); cpF.style.pointerEvents = ''; try { localStorage.setItem('hhCpH', String(cpF.offsetHeight)); } catch {} };
        cpG.addEventListener('pointermove', mv); cpG.addEventListener('pointerup', up); }); }
    Object.assign(cpG.style, { left: cpF.style.left, width: cpF.style.width, top: (parseFloat(cpF.style.top) + parseFloat(cpF.style.height)) + 'px' }); cpG.hidden = WEB;
    try { const w = cpF.contentWindow; if (w && w.KHTCRemote) w.KHTCRemote((S.khtc && S.khtc.edits) || {}); } catch {}
  }
  new MutationObserver(() => cpSync()).observe(root, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('resize', () => { if (cpF && !cpF.hidden) cpSync(); });
  function cpView(W, S) {
    if (!RO) { W.append($('div', 'sb-cpslot')); return; }   // máy tính + web (V1.8.7, chỉ xem): khung bảng tính đặt đè lên ô này (cpSync)
    const K = S.khtc || {}, P = K.snap;
    sec(W, '💼 Quản lý chi phí', P ? 'Nguồn: ' + (P.src || K.src || 'file KHTC') + ' · cập nhật ' + new Date(P.at || Date.now()).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) + (P.n ? ' · ' + P.n + ' ô đã sửa' : '') : '');
    if (!P) { W.append($('div', 'sb-note', 'Chưa có số liệu. Mở HaoHao trên máy tính → tab 💼 Quản lý chi phí → nạp file KHTC (.xlsx); số liệu tự hiện ở đây.')); return; }
    const k = $('div', 'sb-kpis'); (P.kpi || []).forEach(x => k.append(kpi(x.l, money(x.v), x.n, x.g ? 'good' : ''))); W.append(k);
    const box = $('div', 'sb-tw'), t = $('table', 'sb-t sb-cpal'), th = $('thead'), hr = $('tr');
    [['Khoản mục', ''], ['KHTC P. Dự án (đ)', 'r'], ['% giá trước thuế', 'r'], ['Dự thầu (đ)', 'r'], ['Chênh lệch', 'r']].forEach(([l, c]) => hr.append($('th', c, l))); th.append(hr); t.append(th);
    const tb = $('tbody'); (P.alloc || []).forEach(a => { const r = $('tr', a.k === 'res' ? 'res' : a.k === 'base' ? 'base' : ''), d = a.k === 'base' ? 0 : a.v - a.dt, cost = !a.k;
      const dc = $('td', 'r ' + (!a.dt || a.k === 'base' || Math.abs(d) < 1 ? '' : (cost ? d < 0 : d > 0) ? 'ok' : 'bad'), a.k === 'base' || !a.dt ? '' : (d > 0 ? '+' : '−') + money(Math.abs(d)));
      r.append($('td', '', a.l), $('td', 'r b', money(a.v)), $('td', 'r', (Math.round((a.p || 0) * 1000) / 10).toLocaleString('vi-VN') + '%'), $('td', 'r', a.dt ? money(a.dt) : '–'), dc); tb.append(r); });
    t.append(tb); box.append(t); W.append(box, $('div', 'sb-note', 'Điện thoại chỉ xem. Sửa số liệu ở HaoHao trên máy tính (tab 💼 Quản lý chi phí).'));
  }
  function render(force) {
    if (hdFlush) { try { hdFlush(); } catch {} }   // V2.2.32: lưu nốt bản chỉnh tay đang gõ trước khi vẽ lại / đổi tab
    if (rendering) { setTimeout(() => render(force), 0); return; }
    if (!ready || root.hidden || (!force && editing())) return;
    rendering = true; dirty = false;
    try {
      const y = window.scrollY, W = $('div', 'sb-wrap'), S = site(); head(W, S);
      if (!S) welcome(W);
      else {
        fix(S); snapHist(S);
        const nav = $('nav', 'sb-tabs'); nav.setAttribute('aria-label', 'Mục công trình');
        const badge = { task: S.tasks.filter(taskLate).length, issue: S.issues.filter(x => x.st !== 'dong').length, mat: vtOver(S).length, qa: S.subs.filter(subBad).length + (S.qas || []).filter(qaBad).length, mb: mbLate(S).length };   // V1.6.5: số đỏ trên tab Shopdrawing (chờ duyệt / quá hạn) và QA/QC (không đạt, NCR chưa khắc phục)
        if (GL() && !GTABS.includes(tab)) tab = 'plan';
        if (tab === 'sd') tab = 'qa';   // V1.6.8: tab Shopdrawing cũ
        if (tab === 'file' || tab === 'issue') tab = 'dash';   // V2.2.52: bỏ tab Vấn đề (dữ liệu vẫn giữ)   // V2.2.39: bỏ tab Hồ sơ (dữ liệu vẫn giữ)
        TABS.filter(([k]) => (!RO || k !== 'file') && (!GL() || GTABS.includes(k))).forEach(([k, l]) => { const b = $('button', 'sb-tab' + (k === tab ? ' on' : ''), l); b.type = 'button'; if (k === tab) b.setAttribute('aria-current', 'page'); if (badge[k]) b.append($('i', '', String(badge[k]))); b.addEventListener('click', () => { tab = k; render(true); window.scrollTo(0, 0); }); nav.append(b); });
        W.append(nav); const body = $('div', 'sb-body'); (VIEWS[tab] || dash)(body, S); W.append(body);
      }
      const keep = [...root.querySelectorAll('.sb-toast,.sb-dlg')];
      if (S) W.append(peopleDl(S));
      root.replaceChildren(W, ...keep); window.scrollTo(0, y); cpSync();
      root.querySelectorAll('textarea.sb-grow').forEach(grow);
    } finally { rendering = false; }
  }
  window.addEventListener('sb-show', () => render(true));
  chrome.storage.local.get([KEY, 'todos']).then(r => {
    if (r[KEY] && Array.isArray(r[KEY].sites)) data = r[KEY];
    data.sites.forEach(fix); if (!site() && data.sites[0]) data.cur = data.sites[0].id;
    todos = Array.isArray(r.todos) ? r.todos : [];
    if (todoSync()) save();
    gIds = null; gTag(); ready = true; render(true);
  }).catch(() => { ready = true; render(true); });
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== 'local') return;
    if (ch.todos) { todos = Array.isArray(ch.todos.newValue) ? ch.todos.newValue : []; if (ready && todoSync()) { save(); render(); } }
    if (!ch[KEY] || !ch[KEY].newValue) return;
    const v = ch[KEY].newValue, js = JSON.stringify(v);
    if (js === lastSaved || recent.includes(js) || js === JSON.stringify(data)) return;
    if (editing()) { pend = v; return; }
    data = v; data.sites.forEach(fix); lastSaved = js; gIds = null; gTag(); render();
  });
  root.addEventListener('focusout', () => setTimeout(() => { if (editing()) return; if (pend) { data = pend; pend = null; data.sites.forEach(fix); gIds = null; gTag(); lastSaved = JSON.stringify(data); dirty = false; render(true); } else if (dirty) { dirty = false; render(true); } }, 0));
  // nhắc nhật ký: sau 17h chưa ghi nhật ký hôm nay → chấm đỏ trên nút 🏗️ Công trình
  // V1.5.2: bỏ chấm đỏ nhắc ghi nhật ký (anh không dùng nhật ký)
  setTimeout(() => { const b = document.querySelector('.pgsw-o[data-pg="2"]'); if (b) b.classList.remove('sb-dot'); }, 800);
})();
