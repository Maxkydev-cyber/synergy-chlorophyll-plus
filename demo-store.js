/**
 * Static Demo Mode Store (localStorage fallback when no Python/SQLite backend is running).
 * Keeps the Sales Page + Referral Engine + Admin Report Dashboard + CSV Export 100% interactive
 * on free static hosts (Netlify Drop, GitHub Pages, Vercel, Firebase Hosting).
 */
window.SynergyDemoStore = (function () {
  const KEY = 'synergy_chlo_static_db_v6';
  const SETTINGS_KEY = 'synergy_chlo_settings_v7';
  const POINTS_PER_BAHT = 20; // มาตรฐาน 20 แต้ม = 1 บาท (รองรับแลกพอยต์พาร์ตเนอร์ในอนาคต)
  const STAMP_UNIT_POINTS = 100; // 1 แสตมป์ = 100 แต้ม (10 แสตมป์ = 1,000 แต้ม = คูปอง ฿50)
  const STAMP_TARGET = 10;
  const AUTH_SESSION_KEY = 'synergy_chlo_admin_auth_v1';
  const MEMBER_SESSION_KEY = 'synergy_chlo_member_auth_v1';
  const ADMIN_SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes Admin idle timeout
  const MEMBER_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours Member session timeout
  const AUTH_SALT = 'synergy-pabop-2026';
  const ADMIN_USER = 'admin';
  const ADMIN_HASH = 'bc7c3e8c18782d241a3825fa7197ba92c597b619e150c354c0fc39e6b01935cc';
  const DEMO_MEMBER_HASH = 'c129a1e223c5149850b8cb31ed1440a10daf0a97bff03a7ffcca93b898b56cf3';

  function maskIdCard(raw) {
    const d = String(raw || '').replace(/\D+/g, '');
    if (d.length < 4) return '';
    return `X-XXXX-XXXXX-${d.slice(-4, -2)}-${d.slice(-2)}`;
  }

  function maskFriendName(name) {
    const parts = String(name || '').trim().split(/\s+/);
    if (parts.length <= 1) return parts[0] || 'ลูกค้า';
    return `${parts[0]} ${parts[1].slice(0, 1)}***`;
  }

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function setMemberSession(digits) {
    try {
      sessionStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify({
        phoneDigits: digits,
        expiresAt: Date.now() + MEMBER_SESSION_TTL_MS
      }));
    } catch { /* ignore */ }
  }

  function getMemberSessionDigits() {
    try {
      const raw = sessionStorage.getItem(MEMBER_SESSION_KEY);
      if (!raw) return null;
      if (raw.startsWith('{')) {
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.phoneDigits) return null;
        if (parsed.expiresAt && Date.now() > Number(parsed.expiresAt)) {
          sessionStorage.removeItem(MEMBER_SESSION_KEY);
          return null;
        }
        // Sliding expiration on activity
        setMemberSession(parsed.phoneDigits);
        return parsed.phoneDigits;
      }
      // Backward compatibility for plain phoneDigits string
      setMemberSession(raw);
      return raw;
    } catch { /* ignore */ }
    return null;
  }

  async function login(username, password) {
    const u = String(username || '').trim();
    const p = String(password || '');
    if (u !== ADMIN_USER) return { ok: false, error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
    const hash = await sha256Hex(`${AUTH_SALT}:${p}`);
    if (hash !== ADMIN_HASH) return { ok: false, error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
    try {
      const now = Date.now();
      sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({
        username: u,
        loggedInAt: now,
        expiresAt: now + ADMIN_SESSION_TTL_MS
      }));
    } catch { /* ignore */ }
    return { ok: true, authenticated: true, username: u, sessionTimeoutMinutes: 30 };
  }

  function logout() {
    try { sessionStorage.removeItem(AUTH_SESSION_KEY); } catch { /* ignore */ }
    return { ok: true, authenticated: false };
  }

  function getAuth() {
    try {
      const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.username === ADMIN_USER) {
          if (parsed.expiresAt && Date.now() > Number(parsed.expiresAt)) {
            sessionStorage.removeItem(AUTH_SESSION_KEY);
            return { ok: true, authenticated: false, username: null, expired: true };
          }
          // Sliding expiration on active check
          parsed.expiresAt = Date.now() + ADMIN_SESSION_TTL_MS;
          sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(parsed));
          return { ok: true, authenticated: true, username: parsed.username, sessionTimeoutMinutes: 30 };
        }
      }
    } catch { /* ignore */ }
    return { ok: true, authenticated: false, username: null };
  }
  const DEFAULT_SETTINGS = {
    storeId: 'default',
    productName: 'Synergy Health & Wellness Store',
    productSubtitle: 'คลอโรฟิลล์ พลัส และผลิตภัณฑ์ดูแลสุขภาพมาตรฐาน USA',
    topBarNote: 'ผลิตจากโรงงาน Synergy สหรัฐอเมริกา • อย. 10-3-03142-1-0023',
    discountPerBottle: 100,
    commissionPerBottle: 100,
    theme: {
      themeId: 'health',
      customPrimaryHex: '',
      brandName: 'Chlorophyll Plus',
      brandTagline: 'Synergy Health & Wellness Store',
      brandLogoEmoji: '🌿',
      brandLogoUrl: '',
      contactPhone: '089-999-8888',
      contactLine: '@synergyofficial',
      features: {
        affiliate: true,
        loyalty: true,
        excelImport: true
      }
    },
    payment: {
      enableCod: true,
      enableTransfer: true,
      bankName: 'ธนาคารกสิกรไทย (KBANK)',
      bankAccountName: 'บจก. ซินเนอร์จี เวลเนส (ตัวอย่างร้านค้า)',
      bankAccountNumber: '0982445671',
      promptpayId: '0891234567',
      promptpayName: 'บจก. ซินเนอร์จี เวลเนส (ตัวอย่างร้านค้า)',
      customQrImage: '',
      requireSlip: true,
      paymentNote: 'โอนชำระแล้วกรุณาแนบสลิปเพื่อยืนยันยอด แอดมินตรวจสอบและจัดส่งภายใน 24 ชม.',
      slipVerify: {
        enableLocalGuard: true,
        blockDuplicateSlip: true,
        provider: 'none',
        apiEndpoint: '',
        apiKey: '',
        branchId: '',
        autoApproveOnApiPass: true,
        checkReceiverAccount: true
      }
    },
    categories: [
      'คลอโรฟิลล์ & ดีท็อกซ์',
      'ชุดเซตสุดคุ้ม & ของขวัญ',
      'วิตามิน & อาหารเสริม',
      'บำรุงผิว & สุขภาพองค์รวม'
    ],
    packages: [
      { id: 'pkg-1', sku: 'SYN-CHL-01', category: 'คลอโรฟิลล์ & ดีท็อกซ์', bottles: 1, unitLabel: '1 ขวด • 730 มล. (~146 แก้ว)', name: 'Synergy Chlorophyll Plus (ชุดเริ่มต้น 1 ขวด)', sub: 'คลอโรฟิลล์ละลายน้ำ 100% กลิ่นเปปเปอร์มินท์ เหมาะสำหรับผู้เริ่มทดลองดูแลสมดุลร่างกาย', price: 1200, comparePrice: 1450, discountBaht: 100, commissionBaht: 100, pointsEarn: 240, stock: 50, minStock: 10, status: 'active', badge: '', image: '300788_0.jpg' },
      { id: 'pkg-2', sku: 'SYN-CHL-02', category: 'คลอโรฟิลล์ & ดีท็อกซ์', bottles: 2, unitLabel: '2 ขวด • 1,460 มล. (~292 แก้ว)', name: 'Synergy Chlorophyll Plus แพ็กคู่ดูแลต่อเนื่อง (2 ขวด)', sub: 'ยอดนิยมสำหรับลูกค้าประจำและคู่รัก ดื่มสดชื่นคุ้มค่ากว่า', price: 2200, comparePrice: 2900, discountBaht: 200, commissionBaht: 200, pointsEarn: 500, stock: 35, minStock: 10, status: 'active', badge: 'ขายดีแนะนำ', image: '300526_0.jpg' },
      { id: 'pkg-3', sku: 'SYN-SET-03', category: 'ชุดเซตสุดคุ้ม & ของขวัญ', bottles: 3, unitLabel: '3 ขวด • 2,190 มล. (~438 แก้ว)', name: 'ชุดครอบครัวสุขภาพดี (3 ขวด)', sub: 'คุ้มค่าที่สุด ดื่มสดชื่นปรับสมดุลได้ทั้งครอบครัว', price: 3000, comparePrice: 4350, discountBaht: 300, commissionBaht: 300, pointsEarn: 800, stock: 25, minStock: 10, status: 'active', badge: 'ประหยัด ฿1,350', image: '300786_0.jpg' },
      { id: 'pkg-4', sku: 'SYN-SET-05', category: 'ชุดเซตสุดคุ้ม & ของขวัญ', bottles: 5, unitLabel: '5 ขวด • 3,650 มล. (~730 แก้ว)', name: 'ชุดโปรองค์กร / ออฟฟิศ (5 ขวด)', sub: 'ประหยัดสุดสำหรับแชร์ดื่มในออฟฟิศหรือตัวแทนเริ่มต้น', price: 5490, comparePrice: 7250, discountBaht: 500, commissionBaht: 500, pointsEarn: 1500, stock: 8, minStock: 10, status: 'active', badge: 'สุดคุ้ม VIP', image: '300787_0.jpg' },
      { id: 'pkg-5', sku: 'SYN-GIFT-02', category: 'ชุดเซตสุดคุ้ม & ของขวัญ', bottles: 2, unitLabel: '2 ขวด • 1,460 มล. + แก้วเชคพกพา', name: 'ชุดของขวัญสุขภาพดี (2 ขวด + แก้วเชค)', sub: 'จัดเซตพร้อมแก้วเชคพกพา เหมาะซื้อเป็นของขวัญให้ผู้ใหญ่หรือคนพิเศษ', price: 2390, comparePrice: 2990, discountBaht: 200, commissionBaht: 200, pointsEarn: 600, stock: 6, minStock: 10, status: 'active', badge: 'สินค้าใหม่', image: '300785_0.jpg' },
      { id: 'pkg-6', sku: 'SYN-PRO-01', category: 'วิตามิน & อาหารเสริม', bottles: 1, unitLabel: '1 กล่อง • 30 ซอง (รสซิตรัสเบอร์รี)', name: 'Synergy ProArgi-9+ บำรุงหัวใจและหลอดเลือด', sub: 'แอล-อาร์จินีน 5,000 มก. ผสานวิตามิน C, D3, K2 และ B รวม มาตรฐาน USA', price: 1890, comparePrice: 2290, discountBaht: 150, commissionBaht: 200, pointsEarn: 500, stock: 40, minStock: 10, status: 'active', badge: 'ขายดีหมวดวิตามิน', image: 'prod-proargi.png' },
      { id: 'pkg-7', sku: 'SYN-BIO-01', category: 'วิตามิน & อาหารเสริม', bottles: 1, unitLabel: '1 กระปุก • 30 แคปซูล (20B CFU)', name: 'Synergy Biome Probiotic ปรับสมดุลลำไส้', sub: 'โพรไบโอติก 10 สายพันธุ์ 20,000 ล้านตัว + พรีไบโอติก ดูแลระบบขับถ่ายและภูมิคุ้มกัน', price: 1490, comparePrice: 1790, discountBaht: 100, commissionBaht: 150, pointsEarn: 400, stock: 32, minStock: 10, status: 'active', badge: '', image: 'prod-probiotic.png' },
      { id: 'pkg-8', sku: 'SYN-COL-01', category: 'บำรุงผิว & สุขภาพองค์รวม', bottles: 1, unitLabel: '1 กล่อง • 15 ซอง (0% น้ำตาล)', name: 'Synergy Glow Collagen+ คอลลาเจนไตรเปปไทด์', sub: 'คอลลาเจนไตรเปปไทด์ 10,000 มก. ผสาน CoQ10 และวิตามินอี บำรุงผิวกระจ่างใสและข้อต่อ', price: 1290, comparePrice: 1590, discountBaht: 100, commissionBaht: 120, pointsEarn: 300, stock: 45, minStock: 10, status: 'active', badge: 'ผิวใสแนะนำ', image: 'prod-collagen.png' }
    ]
  };

  function getSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const cats = (Array.isArray(parsed.categories) && parsed.categories.length)
          ? parsed.categories
          : DEFAULT_SETTINGS.categories;
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          theme: {
            ...DEFAULT_SETTINGS.theme,
            ...(parsed.theme && typeof parsed.theme === 'object' ? parsed.theme : {}),
            features: {
              ...DEFAULT_SETTINGS.theme.features,
              ...(parsed.theme && parsed.theme.features ? parsed.theme.features : {})
            }
          },
          payment: {
            ...DEFAULT_SETTINGS.payment,
            ...(parsed.payment && typeof parsed.payment === 'object' ? parsed.payment : {}),
            slipVerify: {
              ...DEFAULT_SETTINGS.payment.slipVerify,
              ...((parsed.payment && parsed.payment.slipVerify) || {})
            }
          },
          categories: cats,
          packages: (Array.isArray(parsed.packages) && parsed.packages.length >= 1)
            ? parsed.packages.map((p, idx) => ({
                id: p.id || `pkg-${idx + 1}`,
                sku: p.sku || `SYN-PRD-${String(idx + 1).padStart(2, '0')}`,
                category: p.category || cats[0],
                bottles: Math.max(1, Number(p.bottles) || 1),
                unitLabel: p.unitLabel || `${Math.max(1, Number(p.bottles) || 1)} ชิ้น/ขวด`,
                name: String(p.name || 'สินค้าใหม่').trim(),
                sub: String(p.sub || '').trim(),
                price: Math.max(0, Number(p.price) || 0),
                comparePrice: Math.max(0, Number(p.comparePrice) || 0),
                discountBaht: Math.max(0, Number(p.discountBaht ?? (Math.max(1, Number(p.bottles) || 1) * (parsed.discountPerBottle ?? 100))) || 0),
                commissionBaht: Math.max(0, Number(p.commissionBaht ?? (Math.max(1, Number(p.bottles) || 1) * (parsed.commissionPerBottle ?? 100))) || 0),
                pointsEarn: Math.max(0, Number(p.pointsEarn ?? (Math.round(((Number(p.price) || 0) * 0.01) * POINTS_PER_BAHT / 10) * 10)) || 0),
                stock: Math.max(0, Number(p.stock ?? 50) || 0),
                minStock: Math.max(0, Number(p.minStock ?? 10) || 0),
                status: p.status === 'hidden' ? 'hidden' : 'active',
                badge: String(p.badge || '').trim(),
                image: String(p.image || '').trim() || '300788_0.jpg'
              }))
            : DEFAULT_SETTINGS.packages
        };
      }
    } catch { /* ignore */ }
    return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  }

  function saveSettings(next) {
    const cur = getSettings();
    const cats = (Array.isArray(next.categories) && next.categories.length >= 1)
      ? Array.from(new Set(next.categories.map((c) => String(c || '').trim()).filter(Boolean)))
      : cur.categories;
    const cleanPkgs = (Array.isArray(next.packages) && next.packages.length >= 1)
      ? next.packages.map((p, idx) => {
          const cat = String(p.category || cats[0] || 'ทั่วไป').trim();
          if (cat && !cats.includes(cat)) cats.push(cat);
          return {
            id: p.id || `pkg-${idx + 1}-${Date.now()}`,
            sku: String(p.sku || `SYN-PRD-${String(idx + 1).padStart(2, '0')}`).trim().toUpperCase(),
            category: cat,
            bottles: Math.max(1, Number(p.bottles) || 1),
            unitLabel: p.unitLabel || `${Math.max(1, Number(p.bottles) || 1)} ชิ้น/ขวด`,
            name: String(p.name || 'สินค้าใหม่').trim(),
            sub: String(p.sub || '').trim(),
            price: Math.max(0, Number(p.price) || 0),
            comparePrice: Math.max(0, Number(p.comparePrice) || 0),
            discountBaht: Math.max(0, Number(p.discountBaht ?? (Math.max(1, Number(p.bottles) || 1) * (next.discountPerBottle ?? cur.discountPerBottle ?? 100))) || 0),
            commissionBaht: Math.max(0, Number(p.commissionBaht ?? (Math.max(1, Number(p.bottles) || 1) * (next.commissionPerBottle ?? cur.commissionPerBottle ?? 100))) || 0),
            pointsEarn: Math.max(0, Number(p.pointsEarn ?? (Math.round(((Number(p.price) || 0) * 0.01) * POINTS_PER_BAHT / 10) * 10)) || 0),
            stock: Math.max(0, Number(p.stock ?? 50) || 0),
            minStock: Math.max(0, Number(p.minStock ?? 10) || 0),
            status: p.status === 'hidden' ? 'hidden' : 'active',
            badge: String(p.badge || '').trim(),
            image: String(p.image || '').trim() || '300788_0.jpg'
          };
        })
      : cur.packages;
    const merged = {
      ...cur,
      ...next,
      theme: {
        ...DEFAULT_SETTINGS.theme,
        ...(cur.theme || {}),
        ...(next.theme && typeof next.theme === 'object' ? next.theme : {}),
        features: {
          ...DEFAULT_SETTINGS.theme.features,
          ...((cur.theme && cur.theme.features) || {}),
          ...((next.theme && next.theme.features) || {})
        }
      },
      payment: {
        ...DEFAULT_SETTINGS.payment,
        ...(cur.payment || {}),
        ...(next.payment && typeof next.payment === 'object' ? next.payment : {}),
        slipVerify: {
          ...DEFAULT_SETTINGS.payment.slipVerify,
          ...((cur.payment && cur.payment.slipVerify) || {}),
          ...((next.payment && next.payment.slipVerify) || {})
        }
      },
      categories: cats,
      discountPerBottle: Math.max(0, Number(next.discountPerBottle ?? 100) || 0),
      commissionPerBottle: Math.max(0, Number(next.commissionPerBottle ?? 100) || 0),
      packages: cleanPkgs
    };
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged)); } catch { /* ignore */ }
    return { ok: true, settings: merged };
  }

  function resetSettings() {
    try { localStorage.removeItem(SETTINGS_KEY); } catch { /* ignore */ }
    return { ok: true, settings: getSettings() };
  }

  function normPhone(v) {
    return String(v || '').replace(/\D+/g, '');
  }

  function nowStr() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function seedData() {
    return {
      members: [
        { phone_digits: '0851012001', phone_display: '085-101-2001', name: 'คุณปาล์ม สุขภาพดี', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-2001', kyc_status: 'verified', kyc_full_name: 'นายปาล์ม วัฒนากูล', kyc_id_masked: 'X-XXXX-XXXXX-20-01', kyc_dob: '1990-02-11', kyc_doc_name: 'id-palm.jpg', bank_name: 'ธนาคารกสิกรไทย (KBANK)', bank_account_name: 'นายปาล์ม วัฒนากูล', bank_account_number: '110-2-30001-1', promptpay: '085-101-2001', created_at: '2026-12-28 23:09:00', updated_at: '2026-12-28 23:09:00' },
        { phone_digits: '0861022002', phone_display: '086-102-2002', name: 'คุณมิ้นท์ ออแกนิก', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-2002', kyc_status: 'verified', kyc_full_name: 'นางสาวมิ้นท์ ศรีสุข', kyc_id_masked: 'X-XXXX-XXXXX-20-02', kyc_dob: '1993-06-20', kyc_doc_name: 'id-mint.jpg', bank_name: 'ธนาคารไทยพาณิชย์ (SCB)', bank_account_name: 'นางสาวมิ้นท์ ศรีสุข', bank_account_number: '401-8-30002-2', promptpay: '086-102-2002', created_at: '2026-12-28 23:09:00', updated_at: '2026-12-28 23:09:00' },
        { phone_digits: '0871032003', phone_display: '087-103-2003', name: 'คุณเต้ นักวิ่ง', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-2003', kyc_status: 'verified', kyc_full_name: 'นายเตชินท์ รุ่งเรือง', kyc_id_masked: 'X-XXXX-XXXXX-20-03', kyc_dob: '1988-09-04', kyc_doc_name: 'id-tae.jpg', bank_name: 'ธนาคารกรุงเทพ (BBL)', bank_account_name: 'นายเตชินท์ รุ่งเรือง', bank_account_number: '140-4-30003-3', promptpay: '087-103-2003', created_at: '2026-12-28 23:09:00', updated_at: '2026-12-28 23:09:00' },
        { phone_digits: '0881042004', phone_display: '088-104-2004', name: 'คุณแจน บิวตี้', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-2004', kyc_status: 'verified', kyc_full_name: 'นางสาวเจนจิรา งามดี', kyc_id_masked: 'X-XXXX-XXXXX-20-04', kyc_dob: '1995-01-18', kyc_doc_name: 'id-jan.jpg', bank_name: 'ธนาคารกรุงไทย (KTB)', bank_account_name: 'นางสาวเจนจิรา งามดี', bank_account_number: '412-0-30004-4', promptpay: '088-104-2004', created_at: '2026-12-28 23:09:00', updated_at: '2026-12-28 23:09:00' },
        { phone_digits: '0891052005', phone_display: '089-105-2005', name: 'คุณภูมิ โค้ชฟิต', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-2005', kyc_status: 'verified', kyc_full_name: 'นายภาคภูมิ พลังดี', kyc_id_masked: 'X-XXXX-XXXXX-20-05', kyc_dob: '1991-11-29', kyc_doc_name: 'id-poom.jpg', bank_name: 'ธนาคารทหารไทยธนชาต (TTB)', bank_account_name: 'นายภาคภูมิ พลังดี', bank_account_number: '219-2-30005-5', promptpay: '089-105-2005', created_at: '2026-12-28 23:09:00', updated_at: '2026-12-28 23:09:00' },
        { phone_digits: '0901062006', phone_display: '090-106-2006', name: 'คุณนุ่น วัยใส', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-2006', kyc_status: 'pending', kyc_full_name: 'นางสาวนุ่นนภา ใจใส', kyc_id_masked: 'X-XXXX-XXXXX-20-06', kyc_dob: '1997-04-15', kyc_doc_name: 'id-noon.jpg', bank_name: 'ธนาคารกรุงศรีอยุธยา (BAY)', bank_account_name: 'นางสาวนุ่นนภา ใจใส', bank_account_number: '510-1-30006-6', promptpay: '090-106-2006', created_at: '2026-12-28 23:09:00', updated_at: '2026-12-28 23:09:00' },
        { phone_digits: '0911072007', phone_display: '091-107-2007', name: 'คุณบอส ออฟฟิศ', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-2007', kyc_status: 'pending', kyc_full_name: 'นายบดินทร์ สุขสม', kyc_id_masked: 'X-XXXX-XXXXX-20-07', kyc_dob: '1992-08-09', kyc_doc_name: 'id-boss.jpg', bank_name: 'ธนาคารออมสิน (GSB)', bank_account_name: 'นายบดินทร์ สุขสม', bank_account_number: '020-3-30007-7', promptpay: '091-107-2007', created_at: '2026-12-28 23:09:00', updated_at: '2026-12-28 23:09:00' },
        { phone_digits: '0921082008', phone_display: '092-108-2008', name: 'คุณเกด รักสวย', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-2008', kyc_status: 'pending', kyc_full_name: 'นางสาวเกศรา พรหมมา', kyc_id_masked: 'X-XXXX-XXXXX-20-08', kyc_dob: '1994-12-02', kyc_doc_name: 'id-kate.jpg', bank_name: 'ธนาคารกสิกรไทย (KBANK)', bank_account_name: 'นางสาวเกศรา พรหมมา', bank_account_number: '118-2-30008-8', promptpay: '092-108-2008', created_at: '2026-12-28 23:09:00', updated_at: '2026-12-28 23:09:00' },
        { phone_digits: '0931092009', phone_display: '093-109-2009', name: 'คุณต้า สายกรีน', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-2009', kyc_status: 'unverified', kyc_full_name: '', kyc_id_masked: '', kyc_dob: '', kyc_doc_name: '', bank_name: '', bank_account_name: '', bank_account_number: '', promptpay: '', created_at: '2026-12-28 23:09:00', updated_at: '2026-12-28 23:09:00' },
        { phone_digits: '0941102010', phone_display: '094-110-2010', name: 'คุณออย ชอบแชร์', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-2010', kyc_status: 'unverified', kyc_full_name: '', kyc_id_masked: '', kyc_dob: '', kyc_doc_name: '', bank_name: '', bank_account_name: '', bank_account_number: '', promptpay: '', created_at: '2026-12-28 23:09:00', updated_at: '2026-12-28 23:09:00' },
        { phone_digits: '0928884433', phone_display: '092-888-4433', name: 'คุณดาว ออฟฟิศ', password_hash: '238b2d1da8e153fd27f28803665876e50ce0b329a0d013451072dcd41605c6d9', referral_code: 'CHLO-4433', kyc_status: 'pending', kyc_full_name: 'นางสาวดารินทร์ สุขสม', kyc_id_masked: 'X-XXXX-XXXXX-44-33', kyc_dob: '1993-02-14', kyc_doc_name: 'id-card-dao.jpg', bank_name: 'ธนาคารกรุงศรีอยุธยา (BAY)', bank_account_name: 'นางสาวดารินทร์ สุขสม', bank_account_number: '509-1-66554-3', promptpay: '092-888-4433', created_at: '2026-12-28 21:36:12', updated_at: '2026-12-28 21:36:15' },
        { phone_digits: '0889992211', phone_display: '088-999-2211', name: 'คุณโอ๊ต ฟิตเนส', password_hash: '0b243bd46a6a6a246e696e7a8889b80be3918ee2669e78378159d403f1281094', referral_code: 'CHLO-2211', kyc_status: 'pending', kyc_full_name: 'นายวรพล ฟิตเนส', kyc_id_masked: 'X-XXXX-XXXXX-22-11', kyc_dob: '1990-09-25', kyc_doc_name: 'id-card-oat.jpg', bank_name: 'ธนาคารทหารไทยธนชาต (TTB)', bank_account_name: 'นายวรพล ฟิตเนส', bank_account_number: '218-2-77889-0', promptpay: '088-999-2211', created_at: '2026-12-28 21:35:55', updated_at: '2026-12-28 21:35:59' },
        { phone_digits: '0834445566', phone_display: '083-444-5566', name: 'คุณเอ็ม รักสุขภาพ', password_hash: 'fb57b9b1707c4662b81901287b806a6b2049024ecae55dade8eefaed6a292391', referral_code: 'CHLO-5566', kyc_status: 'pending', kyc_full_name: 'นายธนกฤต รักสุขภาพ', kyc_id_masked: 'X-XXXX-XXXXX-55-66', kyc_dob: '1992-07-12', kyc_doc_name: 'id-card-em.jpg', bank_name: 'ธนาคารกรุงไทย (KTB)', bank_account_name: 'นายธนกฤต รักสุขภาพ', bank_account_number: '411-0-33445-9', promptpay: '083-444-5566', created_at: '2026-12-28 21:35:40', updated_at: '2026-12-28 21:35:43' },
        { phone_digits: '0871112233', phone_display: '087-111-2233', name: 'คุณพลอย ใจเย็น', password_hash: '59c7b6b4904e9d9fae68569bacb9a45d181e0a43243a3307e710835ea0d116ee', referral_code: 'CHLO-2233', kyc_status: 'pending', kyc_full_name: 'นางสาวพลอยไพลิน ใจเย็น', kyc_id_masked: 'X-XXXX-XXXXX-22-33', kyc_dob: '1995-11-05', kyc_doc_name: 'id-card-ploy.jpg', bank_name: 'ธนาคารกรุงเทพ (BBL)', bank_account_name: 'นางสาวพลอยไพลิน ใจเย็น', bank_account_number: '142-4-55667-8', promptpay: '087-111-2233', created_at: '2026-12-28 21:35:25', updated_at: '2026-12-28 21:35:28' },
        { phone_digits: '0867771122', phone_display: '086-777-1122', name: 'คุณต้น พลังบวก', password_hash: 'a65bfa7302038a8b9cbee39f0ad1f4d5423ebea6786d5aa76041aa635122abc4', referral_code: 'CHLO-1122', kyc_status: 'verified', kyc_full_name: 'นายต้นตระกูล พลังบวก', kyc_id_masked: 'X-XXXX-XXXXX-11-22', kyc_dob: '1989-03-18', kyc_doc_name: 'id-card-ton.jpg', bank_name: 'ธนาคารไทยพาณิชย์ (SCB)', bank_account_name: 'นายต้นตระกูล พลังบวก', bank_account_number: '405-1-88991-2', promptpay: '086-777-1122', created_at: '2026-12-28 21:35:09', updated_at: '2026-12-28 21:36:53' },
        { phone_digits: '0812345678', phone_display: '081-234-5678', name: 'คุณบีม สุขใจ', password_hash: '04a746ad698d873a55c63b6492bf2fbd3b11d542d5861e8c53639d0ea81e0a3d', referral_code: 'CHLO-5678', kyc_status: 'verified', kyc_full_name: 'นางสาวบีม สุขใจ', kyc_id_masked: 'X-XXXX-XXXXX-56-78', kyc_dob: '1996-04-10', kyc_doc_name: 'id-card-beam.jpg', bank_name: 'ธนาคารกสิกรไทย (KBANK)', bank_account_name: 'นางสาวบีม สุขใจ', bank_account_number: '081-2-34567-8', promptpay: '081-234-5678', created_at: '2026-12-28 21:34:23', updated_at: '2026-12-28 21:36:52' },
        { phone_digits: '0891234567', phone_display: '089-123-4567', name: 'คุณนัท', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-4567', kyc_status: 'verified', kyc_full_name: 'นายณัฐพล สุขเจริญ', kyc_id_masked: 'X-XXXX-XXXXX-45-67', kyc_dob: '1991-05-14', kyc_doc_name: 'id-card-nut.jpg', bank_name: 'ธนาคารกสิกรไทย (KBANK)', bank_account_name: 'นายณัฐพล สุขเจริญ', bank_account_number: '098-2-44567-1', promptpay: '089-123-4567', created_at: '2026-12-28 16:20:00', updated_at: '2026-12-28 19:00:00' },
        { phone_digits: '0842223344', phone_display: '084-222-3344', name: 'คุณเจ', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-3344', kyc_status: 'pending', kyc_full_name: 'นายเจษฎา ใจดี', kyc_id_masked: 'X-XXXX-XXXXX-33-44', kyc_dob: '1994-08-22', kyc_doc_name: 'id-card-jay.jpg', bank_name: 'ธนาคารไทยพาณิชย์ (SCB)', bank_account_name: 'นายเจษฎา ใจดี', bank_account_number: '402-8-11223-4', promptpay: '084-222-3344', created_at: '2026-12-28 18:10:00', updated_at: '2026-12-28 19:10:00' },
        { phone_digits: '0825558899', phone_display: '082-555-8899', name: 'คุณแพรว', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-8899', kyc_status: 'unverified', kyc_full_name: '', kyc_id_masked: '', kyc_dob: '', kyc_doc_name: '', bank_name: '', bank_account_name: '', bank_account_number: '', promptpay: '', created_at: '2026-12-28 16:21:00', updated_at: '2026-12-28 16:21:00' },
        { phone_digits: '0916667788', phone_display: '091-666-7788', name: 'คุณฟ้า สดใส', password_hash: DEMO_MEMBER_HASH, referral_code: 'CHLO-7788', kyc_status: 'pending', kyc_full_name: 'นางสาวฟ้าใส สดใส', kyc_id_masked: 'X-XXXX-XXXXX-45-67', kyc_dob: '1996-03-15', kyc_doc_name: 'id-card-fah.jpg', bank_name: 'ธนาคารกสิกรไทย (KBANK)', bank_account_name: 'นางสาวฟ้าใส สดใส', bank_account_number: '012-3-45678-9', promptpay: '091-666-7788', created_at: '2026-12-28 18:11:45', updated_at: '2026-12-28 21:14:47' }
      ],
      referrers: [
        { code: 'CHLO-2001', name: 'คุณปาล์ม สุขภาพดี', contact: '085-101-2001', contact_digits: '0851012001', created_at: '2026-12-28 23:09:00' },
        { code: 'CHLO-2002', name: 'คุณมิ้นท์ ออแกนิก', contact: '086-102-2002', contact_digits: '0861022002', created_at: '2026-12-28 23:09:00' },
        { code: 'CHLO-2003', name: 'คุณเต้ นักวิ่ง', contact: '087-103-2003', contact_digits: '0871032003', created_at: '2026-12-28 23:09:00' },
        { code: 'CHLO-2004', name: 'คุณแจน บิวตี้', contact: '088-104-2004', contact_digits: '0881042004', created_at: '2026-12-28 23:09:00' },
        { code: 'CHLO-2005', name: 'คุณภูมิ โค้ชฟิต', contact: '089-105-2005', contact_digits: '0891052005', created_at: '2026-12-28 23:09:00' },
        { code: 'CHLO-2006', name: 'คุณนุ่น วัยใส', contact: '090-106-2006', contact_digits: '0901062006', created_at: '2026-12-28 23:09:00' },
        { code: 'CHLO-2007', name: 'คุณบอส ออฟฟิศ', contact: '091-107-2007', contact_digits: '0911072007', created_at: '2026-12-28 23:09:00' },
        { code: 'CHLO-2008', name: 'คุณเกด รักสวย', contact: '092-108-2008', contact_digits: '0921082008', created_at: '2026-12-28 23:09:00' },
        { code: 'CHLO-2009', name: 'คุณต้า สายกรีน', contact: '093-109-2009', contact_digits: '0931092009', created_at: '2026-12-28 23:09:00' },
        { code: 'CHLO-2010', name: 'คุณออย ชอบแชร์', contact: '094-110-2010', contact_digits: '0941102010', created_at: '2026-12-28 23:09:00' },
        { code: 'CHLO-5678', name: 'คุณบีม สุขใจ', contact: '081-234-5678', contact_digits: '0812345678', created_at: '2026-12-28 21:34:23' },
        { code: 'CHLO-1122', name: 'คุณต้น พลังบวก', contact: '086-777-1122', contact_digits: '0867771122', created_at: '2026-12-28 21:35:09' },
        { code: 'CHLO-2233', name: 'คุณพลอย ใจเย็น', contact: '087-111-2233', contact_digits: '0871112233', created_at: '2026-12-28 21:35:25' },
        { code: 'CHLO-5566', name: 'คุณเอ็ม รักสุขภาพ', contact: '083-444-5566', contact_digits: '0834445566', created_at: '2026-12-28 21:35:40' },
        { code: 'CHLO-2211', name: 'คุณโอ๊ต ฟิตเนส', contact: '088-999-2211', contact_digits: '0889992211', created_at: '2026-12-28 21:35:55' },
        { code: 'CHLO-4433', name: 'คุณดาว ออฟฟิศ', contact: '092-888-4433', contact_digits: '0928884433', created_at: '2026-12-28 21:36:12' },
        { code: 'CHLO-4567', name: 'คุณนัท', contact: '089-123-4567', contact_digits: '0891234567', created_at: '2026-12-28 16:20:00' },
        { code: 'CHLO-3344', name: 'คุณเจ', contact: '084-222-3344', contact_digits: '0842223344', created_at: '2026-12-28 18:10:00' },
        { code: 'CHLO-8899', name: 'คุณแพรว', contact: '082-555-8899', contact_digits: '0825558899', created_at: '2026-12-28 16:21:00' }
      ],
      clicks: [
        { id: 9, referral_code: 'CHLO-5678', referrer_name: 'คุณบีม สุขใจ', source: 'url_visit', created_at: '2026-12-28 21:36:20' },
        { id: 1, referral_code: 'CHLO-4567', referrer_name: 'คุณนัท', source: 'url_visit', created_at: '2026-12-28 16:22:00' },
        { id: 2, referral_code: 'CHLO-4567', referrer_name: 'คุณนัท', source: 'url_visit', created_at: '2026-12-28 16:23:00' },
        { id: 3, referral_code: 'CHLO-8899', referrer_name: 'คุณแพรว', source: 'url_visit', created_at: '2026-12-28 16:24:00' },
        { id: 4, referral_code: 'CHLO-4567', referrer_name: 'คุณนัท', source: 'url_visit', created_at: '2026-12-28 16:26:00' },
        { id: 5, referral_code: 'CHLO-8899', referrer_name: 'คุณแพรว', source: 'url_visit', created_at: '2026-12-28 18:11:00' },
        { id: 6, referral_code: 'CHLO-3344', referrer_name: 'คุณเจ', source: 'url_visit', created_at: '2026-12-28 18:11:20' },
        { id: 7, referral_code: 'CHLO-3344', referrer_name: 'คุณเจ', source: 'url_visit', created_at: '2026-12-28 18:11:40' },
        { id: 8, referral_code: 'CHLO-4567', referrer_name: 'คุณนัท', source: 'url_visit', created_at: '2026-12-28 18:11:55' }
      ],
      orders: [
        { order_id: 'ORD-910006', product: 'Synergy ProArgi-9+ บำรุงหัวใจและหลอดเลือด', package_name: 'Synergy ProArgi-9+ บำรุงหัวใจและหลอดเลือด — 1 กล่อง • 30 ซอง • ฿1,890', bottles: 1, customer_name: 'คุณนุ่น วัยใส', customer_phone: '090-106-2006', customer_address: '15/3 รังสิต ปทุมธานี 12130', payment_method: 'เก็บเงินปลายทาง (COD)', note: '', referral_code: 'CHLO-2001', referrer_name: 'คุณปาล์ม สุขภาพดี', coupon_discount_baht: 250, referrer_commission_baht: 350, self_referral_blocked: 0, order_status: 'shipped', commission_status: 'pending', shipping_carrier: 'Flash Express', tracking_number: 'TH0199000666B', tracking_url: 'https://www.flashexpress.co.th/fle/tracking?se=TH0199000666B', created_at: '2026-12-28 23:09:00' },
        { order_id: 'ORD-910005', product: 'ชุดครอบครัวสุขภาพดี (3 ขวด)', package_name: 'ชุดครอบครัวสุขภาพดี (3 ขวด) — 3 ขวด • 2,190 มล. • ฿3,000', bottles: 3, customer_name: 'คุณปาล์ม สุขภาพดี', customer_phone: '085-101-2001', customer_address: '22/8 พระราม 3 ยานนาวา กรุงเทพฯ 10120', payment_method: 'โอนชำระผ่านธนาคาร / พร้อมเพย์', note: 'ซื้อดื่มทั้งบ้าน', referral_code: 'CHLO-2005', referrer_name: 'คุณภูมิ โค้ชฟิต', coupon_discount_baht: 300, referrer_commission_baht: 300, self_referral_blocked: 0, order_status: 'delivered', commission_status: 'paid', shipping_carrier: 'ไปรษณีย์ไทย (EMS)', tracking_number: 'EF900055551TH', tracking_url: 'https://track.thailandpost.co.th/?trackNumber=EF900055551TH', created_at: '2026-12-28 23:08:00' },
        { order_id: 'ORD-910004', product: 'Synergy Chlorophyll Plus แพ็กคู่ดูแลต่อเนื่อง (2 ขวด)', package_name: 'Synergy Chlorophyll Plus แพ็กคู่ดูแลต่อเนื่อง (2 ขวด) — 2 ขวด • ฿2,200', bottles: 2, customer_name: 'คุณจูน ออฟฟิศ', customer_phone: '088-504-0004', customer_address: '90/5 อโศก วัฒนา กรุงเทพฯ 10110', payment_method: 'เก็บเงินปลายทาง (COD)', note: '', referral_code: 'CHLO-2004', referrer_name: 'คุณแจน บิวตี้', coupon_discount_baht: 200, referrer_commission_baht: 200, self_referral_blocked: 0, order_status: 'shipped', commission_status: 'pending', shipping_carrier: 'SPX Express', tracking_number: 'SPXTH90004444', tracking_url: 'https://spx.co.th/track?SPXTH90004444', created_at: '2026-12-28 23:07:00' },
        { order_id: 'ORD-910003', product: 'Synergy Biome Probiotic ปรับสมดุลลำไส้', package_name: 'Synergy Biome Probiotic ปรับสมดุลลำไส้ — 1 กระปุก • 30 แคปซูล • ฿1,490', bottles: 1, customer_name: 'คุณธีรภัทร แข็งแรง', customer_phone: '087-503-0003', customer_address: '78/1 นิมมาน เชียงใหม่ 50200', payment_method: 'โอนชำระผ่านธนาคาร / พร้อมเพย์', note: '', referral_code: 'CHLO-2003', referrer_name: 'คุณเต้ นักวิ่ง', coupon_discount_baht: 100, referrer_commission_baht: 150, self_referral_blocked: 0, order_status: 'delivered', commission_status: 'approved', shipping_carrier: 'KEX / Kerry Express', tracking_number: 'SDOF90003333', tracking_url: 'https://th.kex-express.com/th/track/?track=SDOF90003333', created_at: '2026-12-28 23:06:00' },
        { order_id: 'ORD-910002', product: 'Synergy Glow Collagen+ คอลลาเจนไตรเปปไทด์', package_name: 'Synergy Glow Collagen+ คอลลาเจนไตรเปปไทด์ — 1 กล่อง • 15 ซอง • ฿1,290', bottles: 1, customer_name: 'คุณแพรวา ผิวดี', customer_phone: '086-502-0002', customer_address: '44/9 เอกมัย วัฒนา กรุงเทพฯ 10110', payment_method: 'เก็บเงินปลายทาง (COD)', note: '', referral_code: 'CHLO-2002', referrer_name: 'คุณมิ้นท์ ออแกนิก', coupon_discount_baht: 100, referrer_commission_baht: 120, self_referral_blocked: 0, order_status: 'delivered', commission_status: 'approved', shipping_carrier: 'J&T Express', tracking_number: '828990002222', tracking_url: 'https://www.jtexpress.co.th/service/track?bills=828990002222', created_at: '2026-12-28 23:05:00' },
        { order_id: 'ORD-910001', product: 'Synergy ProArgi-9+ บำรุงหัวใจและหลอดเลือด', package_name: 'Synergy ProArgi-9+ บำรุงหัวใจและหลอดเลือด — 1 กล่อง • 30 ซอง • ฿1,890', bottles: 1, customer_name: 'คุณวิทวัส รักวิ่ง', customer_phone: '085-501-0001', customer_address: '11/2 รามอินทรา บางเขน กรุงเทพฯ 10220', payment_method: 'โอนชำระผ่านธนาคาร / พร้อมเพย์', note: '', referral_code: 'CHLO-2001', referrer_name: 'คุณปาล์ม สุขภาพดี', coupon_discount_baht: 250, referrer_commission_baht: 350, self_referral_blocked: 0, order_status: 'delivered', commission_status: 'paid', shipping_carrier: 'Flash Express', tracking_number: 'TH0199000111A', tracking_url: 'https://www.flashexpress.co.th/fle/tracking?se=TH0199000111A', created_at: '2026-12-28 23:04:00' },
        { order_id: 'ORD-811147', product: 'Synergy ProArgi-9+ บำรุงหัวใจและหลอดเลือด', package_name: 'Synergy ProArgi-9+ บำรุงหัวใจและหลอดเลือด — 1 กล่อง • 30 ซอง • ฿1,890', bottles: 1, customer_name: 'คุณเก่ง ทดสอบSKU', customer_phone: '096-333-9988', customer_address: '12/3 ทองหล่อ วัฒนา กรุงเทพฯ 10110', payment_method: 'เก็บเงินปลายทาง (COD)', note: '', referral_code: 'CHLO-4567', referrer_name: 'คุณนัท', coupon_discount_baht: 250, referrer_commission_baht: 350, self_referral_blocked: 0, order_status: 'pending', commission_status: 'pending', shipping_carrier: '', tracking_number: '', tracking_url: '', created_at: '2026-12-28 22:46:51' },
        { order_id: 'ORD-586507', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดโปรองค์กร / ออฟฟิศ (5 ขวด) — 5 ขวด • 3,650 มล. (~730 แก้ว) • ฿5,490', bottles: 5, customer_name: 'คุณมินนี่ เพื่อนบีม', customer_phone: '095-111-8899', customer_address: '88/9 สุขุมวิท 24 คลองเตย กรุงเทพฯ 10110', payment_method: 'เก็บเงินปลายทาง (COD)', note: '', referral_code: 'CHLO-5678', referrer_name: 'คุณบีม สุขใจ', coupon_discount_baht: 500, referrer_commission_baht: 500, self_referral_blocked: 0, order_status: 'delivered', commission_status: 'paid', shipping_carrier: 'Flash Express', tracking_number: 'TH0156789999B', tracking_url: 'https://www.flashexpress.co.th/fle/tracking?se=TH0156789999B', created_at: '2026-12-28 21:36:26' },
        { order_id: 'ORD-314387', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดดูแลต่อเนื่อง (ยอดนิยม) — 2 ขวด (1,460 มล.)', bottles: 2, customer_name: 'คุณดาว ออฟฟิศ', customer_phone: '092-888-4433', customer_address: '34/5 สาทรใต้ สาทร กรุงเทพฯ 10120', payment_method: 'เก็บเงินปลายทาง (COD)', note: '', referral_code: null, referrer_name: null, coupon_discount_baht: 0, referrer_commission_baht: 0, self_referral_blocked: 0, order_status: 'shipped', commission_status: 'none', shipping_carrier: 'KEX / Kerry Express', tracking_number: 'SDOF5098123456', tracking_url: 'https://th.kex-express.com/th/track/?track=SDOF5098123456', created_at: '2026-12-28 18:12:00' },
        { order_id: 'ORD-310938', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดดูแลต่อเนื่อง (ยอดนิยม) — 2 ขวด (1,460 มล.)', bottles: 2, customer_name: 'คุณโอ๊ต ฟิตเนส', customer_phone: '088-999-2211', customer_address: '99/3 รัชดาภิเษก ดินแดง กรุงเทพฯ 10400', payment_method: 'โอนชำระผ่านธนาคาร / พร้อมเพย์', note: 'ส่งหลัง 17.00 น.', referral_code: 'CHLO-4567', referrer_name: 'คุณนัท', coupon_discount_baht: 200, referrer_commission_baht: 200, self_referral_blocked: 0, order_status: 'shipped', commission_status: 'pending', shipping_carrier: 'SPX Express', tracking_number: 'SPXTH0499182736', tracking_url: 'https://spx.co.th/track?SPXTH0499182736', created_at: '2026-12-28 18:11:58' },
        { order_id: 'ORD-297938', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดเริ่มต้นดูแลสุขภาพ — 1 ขวด (730 มล.)', bottles: 1, customer_name: 'คุณฟ้า สดใส', customer_phone: '091-666-7788', customer_address: '15/8 หาดใหญ่ สงขลา 90110', payment_method: 'เก็บเงินปลายทาง (COD)', note: '', referral_code: 'CHLO-3344', referrer_name: 'คุณเจ', coupon_discount_baht: 100, referrer_commission_baht: 100, self_referral_blocked: 0, order_status: 'shipped', commission_status: 'pending', shipping_carrier: 'Flash Express', tracking_number: 'TH0199887766Z', tracking_url: 'https://www.flashexpress.co.th/fle/tracking?se=TH0199887766Z', created_at: '2026-12-28 18:11:45' },
        { order_id: 'ORD-294788', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดครอบครัวสุขภาพดี — 3 ขวด (2,190 มล.)', bottles: 3, customer_name: 'คุณเอ็ม รักสุขภาพ', customer_phone: '083-444-5566', customer_address: '210 ถ.มิตรภาพ เมือง ขอนแก่น 40000', payment_method: 'โอนชำระผ่านธนาคาร / พร้อมเพย์', note: 'สั่งให้คุณแม่ด้วย', referral_code: 'CHLO-3344', referrer_name: 'คุณเจ', coupon_discount_baht: 300, referrer_commission_baht: 300, self_referral_blocked: 0, order_status: 'shipped', commission_status: 'pending', shipping_carrier: 'J&T Express', tracking_number: '828911223344', tracking_url: 'https://www.jtexpress.co.th/service/track?bills=828911223344', created_at: '2026-12-28 18:11:25' },
        { order_id: 'ORD-283446', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดดูแลต่อเนื่อง (ยอดนิยม) — 2 ขวด (1,460 มล.)', bottles: 2, customer_name: 'คุณพลอย ใจเย็น', customer_phone: '087-111-2233', customer_address: '77/12 อารีย์ พญาไท กรุงเทพฯ 10400', payment_method: 'เก็บเงินปลายทาง (COD)', note: 'ฝากวางไว้ที่นิติคอนโด', referral_code: 'CHLO-8899', referrer_name: 'คุณแพรว', coupon_discount_baht: 200, referrer_commission_baht: 200, self_referral_blocked: 0, order_status: 'shipped', commission_status: 'pending', shipping_carrier: 'ไปรษณีย์ไทย (EMS)', tracking_number: 'EF123456789TH', tracking_url: 'https://track.thailandpost.co.th/?trackNumber=EF123456789TH', created_at: '2026-12-28 18:11:05' },
        { order_id: 'ORD-669302', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดดูแลต่อเนื่อง (ยอดนิยม) — 2 ขวด (1,460 มล.)', bottles: 2, customer_name: 'คุณนัท ทดสอบซื้อเอง', customer_phone: '089-123-4567', customer_address: '55/1 ลาดพร้าว กรุงเทพฯ 10230', payment_method: 'เก็บเงินปลายทาง (COD)', note: '', referral_code: 'CHLO-4567', referrer_name: 'คุณนัท', coupon_discount_baht: 0, referrer_commission_baht: 0, self_referral_blocked: 1, order_status: 'pending', commission_status: 'blocked_self_ref', created_at: '2026-12-28 16:26:10' },
        { order_id: 'ORD-665691', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดเริ่มต้นดูแลสุขภาพ — 1 ขวด (730 มล.)', bottles: 1, customer_name: 'คุณกิตติ ตรงไปตรงมา', customer_phone: '085-999-0011', customer_address: '9/1 บางนา กรุงเทพฯ 10260', payment_method: 'โอนชำระผ่านธนาคาร / พร้อมเพย์', note: '', referral_code: null, referrer_name: null, coupon_discount_baht: 0, referrer_commission_baht: 0, self_referral_blocked: 0, order_status: 'pending', commission_status: 'none', created_at: '2026-12-28 16:25:00' },
        { order_id: 'ORD-648941', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดเริ่มต้นดูแลสุขภาพ — 1 ขวด (730 มล.)', bottles: 1, customer_name: 'คุณเมย์ ใสใส', customer_phone: '090-333-4455', customer_address: '45/2 พระราม 9 ห้วยขวาง กรุงเทพฯ 10310', payment_method: 'เก็บเงินปลายทาง (COD)', note: '', referral_code: 'CHLO-8899', referrer_name: 'คุณแพรว', coupon_discount_baht: 100, referrer_commission_baht: 100, self_referral_blocked: 0, order_status: 'pending', commission_status: 'pending', created_at: '2026-12-28 16:24:12' },
        { order_id: 'ORD-644842', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดครอบครัวสุขภาพดี — 3 ขวด (2,190 มล.)', bottles: 3, customer_name: 'คุณต้น พลังบวก', customer_phone: '086-777-1122', customer_address: '88/9 นิมมานเหมินท์ เมือง เชียงใหม่ 50200', payment_method: 'โอนชำระผ่านธนาคาร / พร้อมเพย์', note: 'ซื้อทานทั้งบ้าน', referral_code: 'CHLO-4567', referrer_name: 'คุณนัท', coupon_discount_baht: 300, referrer_commission_baht: 300, self_referral_blocked: 0, order_status: 'delivered', commission_status: 'paid', shipping_carrier: 'Flash Express', tracking_number: 'TH0148293011A', tracking_url: 'https://www.flashexpress.co.th/fle/tracking?se=TH0148293011A', created_at: '2026-12-28 16:23:18' },
        { order_id: 'ORD-626190', product: 'Synergy Chlorophyll Plus', package_name: 'ชุดดูแลต่อเนื่อง (ยอดนิยม) — 2 ขวด (1,460 มล.)', bottles: 2, customer_name: 'คุณบีม สุขใจ', customer_phone: '081-234-5678', customer_address: '123/4 สุขุมวิท 55 วัฒนา กรุงเทพฯ 10110', payment_method: 'เก็บเงินปลายทาง (COD)', note: 'ส่งช่วงบ่าย', referral_code: 'CHLO-4567', referrer_name: 'คุณนัท', coupon_discount_baht: 200, referrer_commission_baht: 200, self_referral_blocked: 0, order_status: 'delivered', commission_status: 'approved', shipping_carrier: 'J&T Express', tracking_number: '828910442211', tracking_url: 'https://www.jtexpress.co.th/service/track?bills=828910442211', created_at: '2026-12-28 16:22:08' }
      ]
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    const init = seedData();
    save(init);
    return init;
  }

  function save(db) {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch { /* ignore */ }
  }

  function upsertReferrer(code, name, contact) {
    const db = load();
    const cleanCode = String(code || '').trim().toUpperCase();
    const existing = db.referrers.find((r) => r.code === cleanCode);
    if (existing) {
      existing.name = name;
      existing.contact = contact;
      existing.contact_digits = normPhone(contact);
    } else {
      db.referrers.unshift({
        code: cleanCode,
        name,
        contact,
        contact_digits: normPhone(contact),
        created_at: nowStr()
      });
    }
    save(db);
    return { ok: true, code: cleanCode, name, contact };
  }

  function trackClick(code, owner, source) {
    const db = load();
    db.clicks.unshift({
      id: Date.now(),
      referral_code: String(code || '').trim().toUpperCase(),
      referrer_name: owner || '',
      source: source || 'link',
      created_at: nowStr()
    });
    save(db);
    return { ok: true };
  }

  function createOrder(payload) {
    const db = load();
    const bottles = Math.max(1, Number(payload.bottles) || 1);
    const refCode = payload.referralCode ? String(payload.referralCode).trim().toUpperCase() : null;
    let refName = payload.referrerName || null;
    let blocked = 0;
    const custDigits = normPhone(payload.customerPhone);
    const loggedInDigits = getMemberSessionDigits();
    const memberOwnerDigits = loggedInDigits || custDigits;
    const ownerMember = loggedInDigits ? (db.members || []).find((x) => x.phone_digits === loggedInDigits) : null;

    if (refCode) {
      const refRow = db.referrers.find((r) => r.code === refCode);
      if (refRow) {
        refName = refRow.name;
        if (refRow.contact_digits && ((custDigits && custDigits === refRow.contact_digits) || (memberOwnerDigits && memberOwnerDigits === refRow.contact_digits))) {
          blocked = 1;
        }
      }
    }

    const st = getSettings();
    const matchedPkg = (st.packages || []).find((p) => (payload.productId && p.id === payload.productId) || p.name === payload.product);
    const prodDisc = matchedPkg && matchedPkg.discountBaht !== undefined ? Number(matchedPkg.discountBaht) : (bottles * st.discountPerBottle);
    const prodComm = matchedPkg && matchedPkg.commissionBaht !== undefined ? Number(matchedPkg.commissionBaht) : (bottles * st.commissionPerBottle);
    const discount = refCode && !blocked ? Math.max(0, prodDisc) : 0;
    const commission = refCode && !blocked ? Math.max(0, prodComm) : 0;
    const commStatus = refCode ? (blocked ? 'blocked_self_ref' : (commission > 0 ? 'pending' : 'none')) : 'none';
    const orderId = `ORD-${String(Date.now()).slice(-6)}`;
    const createdAt = nowStr();
    const pointsEarned = matchedPkg && matchedPkg.pointsEarn !== undefined ? Math.max(0, Number(matchedPkg.pointsEarn) || 0) : (bottles * 240);

    db.vouchers = db.vouchers || [];
    db.pointTransactions = db.pointTransactions || [];
    const voucherCode = String(payload.voucherCode || '').trim().toUpperCase();
    let pointsDiscount = 0;
    if (voucherCode) {
      const vrow = db.vouchers.find((v) => v.voucher_code === voucherCode);
      if (!vrow || vrow.status !== 'active') {
        return { ok: false, error: `คูปองแต้มสะสม ${voucherCode} ไม่ถูกต้องหรือถูกใช้งานไปแล้ว` };
      }
      pointsDiscount = Math.max(0, Number(vrow.discount_baht) || 0);
      vrow.status = 'used';
      vrow.used_order_id = orderId;
      vrow.used_at = createdAt;
    }

    const slipData = String(payload.paymentSlipData || '').startsWith('data:image/') ? String(payload.paymentSlipData).slice(0, 900000) : '';
    const slipName = String(payload.paymentSlipName || '').trim().slice(0, 120);
    const slipSha = String(payload.slipRawHash || '').trim().slice(0, 128) || (slipData ? `len_${slipData.length}_${slipData.slice(24, 64)}` : '');
    const slipQr = String(payload.slipQrPayload || '').trim().slice(0, 400);
    const slipTransRef = String(payload.slipTransRef || '').trim().slice(0, 120);
    const slipSendingBank = String(payload.slipSendingBank || '').trim().slice(0, 100);
    const slipEditors = Array.isArray(payload.slipEditors) ? payload.slipEditors.filter(Boolean) : [];
    const svCfg = (st.payment && st.payment.slipVerify) || DEFAULT_SETTINGS.payment.slipVerify;

    let slipRiskLevel = '';
    const slipRiskFlags = [];
    let slipDuplicateOf = '';
    if (slipData) {
      const dup = (db.orders || []).find((o) =>
        o.order_status !== 'cancelled' && (
          (slipTransRef && o.slip_trans_ref && o.slip_trans_ref === slipTransRef) ||
          (slipSha && o.slip_sha256 && o.slip_sha256 === slipSha)
        )
      );
      if (dup) {
        slipDuplicateOf = dup.order_id;
        if (svCfg.blockDuplicateSlip !== false) {
          return {
            ok: false,
            error: `🚨 ตรวจพบสลิปโอนเงินซ้ำกับออเดอร์ ${dup.order_id}! กรุณาแนบสลิปการโอนใหม่สำหรับคำสั่งซื้อนี้ครับ`,
            duplicateOrderId: dup.order_id
          };
        }
        slipRiskLevel = 'duplicate';
        slipRiskFlags.push(`🚨 พบสลิปซ้ำกับออเดอร์ ${dup.order_id}`);
      }
      if (slipEditors.length) {
        slipRiskFlags.push(`⚠️ พบร่องรอยโปรแกรมแต่งภาพในไฟล์ (${slipEditors.join(', ')})`);
        if (slipRiskLevel !== 'duplicate') slipRiskLevel = 'high';
      }
      if (slipTransRef) {
        slipRiskFlags.push(`✓ พบ Mini-QR ธนาคารไทย: ${slipSendingBank || 'ธนาคารไทย'} (Ref: ${slipTransRef})`);
        if (!slipRiskLevel) slipRiskLevel = 'low';
      } else {
        slipRiskFlags.push('🔍 ไม่พบ Mini-QR จากการสแกนเบื้องต้น (แนะนำแอดมินตรวจยอดกับแอปธนาคาร)');
        if (!slipRiskLevel) slipRiskLevel = 'medium';
      }
      if (svCfg.provider && svCfg.provider !== 'none') {
        slipRiskFlags.push(`ℹ️ โหมดออนไลน์สาธิต: ตั้งค่าผู้ให้บริการ ${svCfg.provider.toUpperCase()} แล้ว (ตรวจเรียลไทม์เมื่อรันบน Python/Docker Server)`);
      }
    }

    db.orders.unshift({
      order_id: orderId,
      product: payload.product || 'Synergy Chlorophyll Plus',
      package_name: payload.package || '',
      bottles,
      customer_name: payload.customerName,
      customer_phone: payload.customerPhone,
      customer_address: payload.customerAddress,
      payment_method: payload.paymentMethod,
      note: payload.note || '',
      referral_code: refCode,
      referrer_name: refName,
      coupon_discount_baht: discount,
      referrer_commission_baht: commission,
      self_referral_blocked: blocked,
      order_status: 'pending',
      commission_status: commStatus,
      shipping_carrier: '',
      tracking_number: '',
      tracking_url: '',
      points_earned: pointsEarned,
      voucher_code_used: voucherCode,
      points_discount_baht: pointsDiscount,
      member_phone_digits: memberOwnerDigits,
      payment_slip_data: slipData,
      payment_slip_name: slipName,
      payment_verified: 0,
      payment_verified_at: '',
      slip_sha256: slipSha,
      slip_qr_payload: slipQr,
      slip_trans_ref: slipTransRef,
      slip_sending_bank: slipSendingBank,
      slip_risk_level: slipRiskLevel,
      slip_risk_flags: JSON.stringify(slipRiskFlags),
      slip_duplicate_of: slipDuplicateOf,
      slip_api_status: (svCfg.provider && svCfg.provider !== 'none') ? 'demo_configured' : 'not_configured',
      slip_api_detail: '',
      created_at: createdAt
    });
    save(db);
    // Deduct 1 stock unit from matched catalog item
    if (st && Array.isArray(st.packages)) {
      const targetPkg = st.packages.find((p) => (payload.productId && p.id === payload.productId) || p.name === payload.product);
      if (targetPkg && Number(targetPkg.stock ?? 50) > 0) {
        targetPkg.stock = Number(targetPkg.stock ?? 50) - 1;
        saveSettings(st);
      }
    }
    return {
      ok: true,
      orderId,
      referralCode: refCode,
      referrerName: refName,
      couponDiscountBaht: discount,
      referrerCommissionBaht: commission,
      selfReferralBlocked: Boolean(blocked),
      orderStatus: 'pending',
      commissionStatus: commStatus,
      pointsEarned,
      voucherCodeUsed: voucherCode,
      pointsDiscountBaht: pointsDiscount,
      memberPhoneDigits: memberOwnerDigits,
      memberName: ownerMember ? ownerMember.name : null,
      hasPaymentSlip: Boolean(slipData),
      paymentSlipName: slipName,
      slipRiskLevel,
      slipRiskFlags,
      createdAt
    };
  }

  function buildDemoSlipSvgDataUrl(bankTitle, colorHex, amountBaht, senderName, refCode, dateStr, isSuspicious) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="470" viewBox="0 0 360 470">
      <rect width="360" height="470" rx="18" fill="#ffffff"/>
      <rect width="360" height="78" rx="18" fill="${colorHex}"/>
      <rect y="58" width="360" height="20" fill="${colorHex}"/>
      <text x="180" y="34" fill="#ffffff" font-family="sans-serif" font-size="18" font-weight="700" text-anchor="middle">${bankTitle}</text>
      <text x="180" y="58" fill="#e2f8ec" font-family="sans-serif" font-size="12" text-anchor="middle">${isSuspicious ? '⚠ ตัวอย่างสลิปต้องสงสัย (Demo Test)' : 'โอนเงินสำเร็จ • E-Slip Verified Demo'}</text>
      <circle cx="180" cy="116" r="22" fill="${isSuspicious ? '#fee2e2' : '#dcfce7'}"/>
      <text x="180" y="123" fill="${isSuspicious ? '#dc2626' : '#15803d'}" font-family="sans-serif" font-size="22" font-weight="700" text-anchor="middle">${isSuspicious ? '!' : '✓'}</text>
      <text x="180" y="162" fill="#0f172a" font-family="sans-serif" font-size="26" font-weight="800" text-anchor="middle">฿${Number(amountBaht || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })}</text>
      <text x="180" y="184" fill="#64748b" font-family="sans-serif" font-size="11" text-anchor="middle">${dateStr}</text>
      <line x1="28" y1="204" x2="332" y2="204" stroke="#e2e8f0" stroke-dasharray="5,4"/>
      <text x="28" y="232" fill="#64748b" font-family="sans-serif" font-size="11">จากผู้โอน</text>
      <text x="332" y="232" fill="#0f172a" font-family="sans-serif" font-size="13" font-weight="700" text-anchor="end">${senderName}</text>
      <text x="28" y="264" fill="#64748b" font-family="sans-serif" font-size="11">ไปยังบัญชีร้านค้า</text>
      <text x="332" y="264" fill="#0f172a" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="end">บจก. ซินเนอร์จี เวลเนส</text>
      <text x="332" y="282" fill="#475569" font-family="monospace" font-size="11" text-anchor="end">KBANK • 0982445671</text>
      <text x="28" y="314" fill="#64748b" font-family="sans-serif" font-size="11">เลขที่อ้างอิง (Ref)</text>
      <text x="332" y="314" fill="#0f172a" font-family="monospace" font-size="11" font-weight="700" text-anchor="end">${refCode}</text>
      <rect x="28" y="340" width="304" height="96" rx="12" fill="#f8fafc" stroke="#e2e8f0"/>
      <rect x="44" y="356" width="64" height="64" rx="6" fill="#0f172a"/>
      <rect x="52" y="364" width="18" height="18" fill="#ffffff"/>
      <rect x="82" y="364" width="18" height="18" fill="#ffffff"/>
      <rect x="52" y="394" width="18" height="18" fill="#ffffff"/>
      <rect x="78" y="390" width="10" height="10" fill="#ffffff"/>
      <text x="122" y="376" fill="#0f172a" font-family="sans-serif" font-size="12" font-weight="700">BOT Mini-QR ตรวจสอบสลิป</text>
      <text x="122" y="396" fill="#475569" font-family="monospace" font-size="10">Ref: ${refCode}</text>
      <text x="122" y="414" fill="${isSuspicious ? '#b91c1c' : '#15803d'}" font-family="sans-serif" font-size="10" font-weight="700">${isSuspicious ? '⚠ ตรวจพบ Metadata แก้ไขภาพ' : '✓ โครงสร้างสลิปธนาคารปกติ'}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function ensureDemoSlipsSeeded(db) {
    if (!db || !Array.isArray(db.orders)) return;
    if (db.orders.some((o) => o.payment_slip_data)) return;
    const transferOrders = db.orders.filter((o) => o.order_status !== 'cancelled' && String(o.payment_method || '').includes('โอนชำระ'));
    if (!transferOrders.length) return;
    const st = getSettings();
    const priceByB = {};
    (st.packages || []).forEach((p) => { if (!priceByB[p.bottles]) priceByB[p.bottles] = Number(p.price) || 1200; });
    const calcNet = (o) => Math.max(0, (priceByB[o.bottles] || o.bottles * 1200) - (Number(o.coupon_discount_baht) || 0) - (Number(o.points_discount_baht) || 0));

    // Sample 1: Pending slip with valid KBANK Mini-QR ready for Admin to inspect & approve!
    if (transferOrders[0]) {
      const o = transferOrders[0];
      const net = calcNet(o);
      o.payment_slip_data = buildDemoSlipSvgDataUrl('K PLUS • กสิกรไทย', '#138f2d', net, o.customer_name, '014251229900118822', o.created_at, false);
      o.payment_slip_name = `kplus-slip-${o.order_id}.png`;
      o.payment_verified = 0;
      o.payment_verified_at = '';
      o.slip_sha256 = 'a94f3c8e12b704d6f891a2c3e4567890abcd1234ef5678901234567890abcdef';
      o.slip_trans_ref = '014251229900118822';
      o.slip_sending_bank = 'ธนาคารกสิกรไทย (KBANK)';
      o.slip_risk_level = 'low';
      o.slip_risk_flags = JSON.stringify([
        '✓ พบ Mini-QR ธนาคารไทย: ธนาคารกสิกรไทย (KBANK) (Ref: 014251229900118822)',
        '✓ ไม่พบสลิปซ้ำในฐานข้อมูล และไม่พบร่องรอยโปรแกรมแต่งภาพ'
      ]);
    }
    // Sample 2: Pending high-risk slip (Photoshop metadata detected!) to demo Anti-Fake-Slip alert!
    if (transferOrders[1]) {
      const o = transferOrders[1];
      const net = calcNet(o);
      o.payment_slip_data = buildDemoSlipSvgDataUrl('SCB EASY • ไทยพาณิชย์', '#4e2a84', net, o.customer_name, '20261229SCB009911', o.created_at, true);
      o.payment_slip_name = `edited-slip-demo-${o.order_id}.png`;
      o.payment_verified = 0;
      o.payment_verified_at = '';
      o.slip_sha256 = 'c2b95bfad9aa776a991234567890abcdef1234567890abcdef1234567890aaaa';
      o.slip_trans_ref = '';
      o.slip_sending_bank = '';
      o.slip_risk_level = 'high';
      o.slip_risk_flags = JSON.stringify([
        '⚠️ พบร่องรอยโปรแกรมแต่งภาพในไฟล์ (Adobe Photoshop, Canva)',
        '🔍 ไม่พบ Mini-QR จากการสแกนเบื้องต้น (แนะนำแอดมินตรวจยอดกับแอปธนาคารก่อนอนุมัติ)'
      ]);
    }
    // Sample 3: Already verified slip so Verified KPI card shows real confirmed amount!
    if (transferOrders[2]) {
      const o = transferOrders[2];
      const net = calcNet(o);
      o.payment_slip_data = buildDemoSlipSvgDataUrl('K PLUS • กสิกรไทย', '#138f2d', net, o.customer_name, '014251228877665544', o.created_at, false);
      o.payment_slip_name = `kplus-verified-${o.order_id}.png`;
      o.payment_verified = 1;
      o.payment_verified_at = o.created_at;
      o.slip_sha256 = '77e210ab98cd76ef543210fedcba9876543210abcdef1234567890abcdef9988';
      o.slip_trans_ref = '014251228877665544';
      o.slip_sending_bank = 'ธนาคารกสิกรไทย (KBANK)';
      o.slip_risk_level = 'low';
      o.slip_risk_flags = JSON.stringify([
        '✓ พบ Mini-QR ธนาคารไทย: ธนาคารกสิกรไทย (KBANK) (Ref: 014251228877665544)',
        '✓ แอดมินตรวจสอบและยืนยันยอดเงินเข้าบัญชีเรียบร้อยแล้ว'
      ]);
    }
    save(db);
  }

  function buildDemoPayoutSlipSvgDataUrl(amountBaht, recipientName, bankLabel, accNo, refCode, dateStr) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="460" viewBox="0 0 360 460">
      <rect width="360" height="460" rx="18" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
      <rect width="360" height="74" rx="18" fill="#0f5132"/>
      <rect y="52" width="360" height="22" fill="#0f5132"/>
      <text x="24" y="34" fill="#ffffff" font-family="sans-serif" font-size="14" font-weight="700">สลิปโอนจ่ายค่าคอมมิชชั่น • K PLUS</text>
      <text x="24" y="56" fill="#d1fae5" font-family="sans-serif" font-size="12">✓ โอนเงินสำเร็จ • ${dateStr}</text>
      <circle cx="318" cy="38" r="16" fill="#22c55e"/>
      <text x="318" y="44" fill="#ffffff" font-family="sans-serif" font-size="18" font-weight="800" text-anchor="middle">✓</text>
      <text x="180" y="114" fill="#64748b" font-family="sans-serif" font-size="12" text-anchor="middle">ยอดโอนค่าคอมมิชชั่นให้ผู้แนะนำ</text>
      <text x="180" y="152" fill="#0f5132" font-family="sans-serif" font-size="32" font-weight="800" text-anchor="middle">฿${Number(amountBaht || 0).toLocaleString('th-TH')}.00</text>
      <line x1="28" y1="176" x2="332" y2="176" stroke="#e2e8f0" stroke-dasharray="5 5"/>
      <text x="28" y="206" fill="#64748b" font-family="sans-serif" font-size="11">จากบัญชีร้านค้า</text>
      <text x="332" y="206" fill="#0f172a" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="end">บจก. ซินเนอร์จี้ เวลเนส ไทยแลนด์</text>
      <text x="28" y="238" fill="#64748b" font-family="sans-serif" font-size="11">ไปยังผู้แนะนำ</text>
      <text x="332" y="238" fill="#0f172a" font-family="sans-serif" font-size="12" font-weight="700" text-anchor="end">${recipientName}</text>
      <text x="28" y="268" fill="#64748b" font-family="sans-serif" font-size="11">ธนาคาร / เลขบัญชี</text>
      <text x="332" y="268" fill="#0f5132" font-family="monospace" font-size="11" font-weight="700" text-anchor="end">${bankLabel} • ${accNo}</text>
      <text x="28" y="300" fill="#64748b" font-family="sans-serif" font-size="11">เลขที่อ้างอิง (Ref)</text>
      <text x="332" y="300" fill="#0f172a" font-family="monospace" font-size="11" font-weight="700" text-anchor="end">${refCode}</text>
      <rect x="28" y="330" width="304" height="92" rx="12" fill="#f0fdf4" stroke="#bbf7d0"/>
      <text x="180" y="366" fill="#15803d" font-family="sans-serif" font-size="13" font-weight="800" text-anchor="middle">✓ โอนค่าคอมมิชชั่นเรียบร้อยแล้ว</text>
      <text x="180" y="388" fill="#166534" font-family="sans-serif" font-size="11" text-anchor="middle">บันทึกหลักฐานและวันเวลาโอนเข้าระบบอัตโนมัติ</text>
      <text x="180" y="408" fill="#475569" font-family="monospace" font-size="10" text-anchor="middle">${dateStr}</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function ensureDemoPayoutSlipsSeeded(db) {
    if (!db || !Array.isArray(db.orders)) return;
    const paidOrders = db.orders.filter((o) => o.commission_status === 'paid' && Number(o.referrer_commission_baht || 0) > 0);
    if (!paidOrders.length) return;
    const memberByCode = {};
    (db.members || []).forEach((m) => { memberByCode[m.referral_code] = m; });
    let changed = false;
    paidOrders.forEach((o) => {
      if (!o.payout_paid_at) {
        o.payout_paid_at = o.created_at || nowStr();
        changed = true;
      }
      if (!o.payout_slip_data) {
        const m = memberByCode[o.referral_code] || {};
        const bankShort = (m.bank_name || 'KBANK').replace(/^ธนาคาร/, '').slice(0, 18);
        const acc = m.bank_account_number || '0982445671';
        const rName = m.bank_account_name || o.referrer_name || o.referral_code;
        o.payout_slip_data = buildDemoPayoutSlipSvgDataUrl(
          o.referrer_commission_baht, rName, bankShort, acc, `PAY-${o.order_id.replace('ORD-', '')}`, o.payout_paid_at
        );
        o.payout_slip_name = `payout-slip-${o.order_id}.png`;
        o.payout_note = o.payout_note || 'โอนค่าคอมมิชชั่นรอบปกติเรียบร้อยแล้ว';
        changed = true;
      }
    });
    if (changed) save(db);
  }

  function ensurePointsSeeded(db) {
    ensureDemoSlipsSeeded(db);
    ensureDemoPayoutSlipsSeeded(db);
    if (!Array.isArray(db.pointTransactions) || !Array.isArray(db.vouchers)) {
      const ts = nowStr();
      db.pointTransactions = db.pointTransactions || [];
      db.vouchers = db.vouchers || [];
      if (db.pointTransactions.length === 0) {
        const st = getSettings();
        const ptsByB = {};
        (st.packages || []).forEach((p) => { if (!ptsByB[p.bottles]) ptsByB[p.bottles] = Number(p.pointsEarn) || 240; });
        (db.orders || []).forEach((o, i) => {
          if (!o.points_earned) o.points_earned = ptsByB[o.bottles] || (o.bottles * 240);
          if (o.order_status === 'delivered') {
            const pdig = normPhone(o.customer_phone);
            if (pdig) {
              db.pointTransactions.push({
                id: 100 + i,
                phone_digits: pdig,
                member_name: o.customer_name,
                tx_type: 'earn',
                points: o.points_earned,
                baht_value: Math.round((o.points_earned / POINTS_PER_BAHT) * 100) / 100,
                ref_id: o.order_id,
                note: `รับแต้มจากคำสั่งซื้อ ${o.order_id}`,
                created_at: o.created_at
              });
            }
          }
        });
        db.pointTransactions.unshift(
          { id: 903, phone_digits: '0891234567', member_name: 'คุณนัท', tx_type: 'bonus', points: 840, baht_value: 42, ref_id: 'CAMP-STAMP', note: 'โบนัสสะสมยอดซื้อประจำเดือน (ครบ 10 แสตมป์พร้อมแลก)', created_at: ts },
          { id: 902, phone_digits: '0891234567', member_name: 'คุณนัท', tx_type: 'redeem', points: -1000, baht_value: 50, ref_id: 'PTS-VIP50', note: 'แลกคูปองส่วนลดเงินสด ฿50 (PTS-VIP50)', created_at: ts },
          { id: 901, phone_digits: '0891234567', member_name: 'คุณนัท', tx_type: 'bonus', points: 1400, baht_value: 70, ref_id: 'CAMP-WELCOME', note: 'โบนัสต้อนรับสมาชิก VIP & สะสมแสตมป์ครบ 10 ดวง', created_at: ts }
        );
        db.vouchers.unshift({
          voucher_code: 'PTS-VIP50',
          phone_digits: '0891234567',
          member_name: 'คุณนัท',
          title: 'คูปองส่วนลดเงินสด ฿50 (แลก 1,000 แต้ม)',
          points_cost: 1000,
          discount_baht: 50,
          status: 'active',
          used_order_id: '',
          created_at: ts,
          used_at: ''
        });
        save(db);
      }
    }
    return db;
  }

  function creditOrderPointsDemo(db, row) {
    ensurePointsSeeded(db);
    const pts = Number(row.points_earned) || (Number(row.bottles || 1) * 240);
    if (pts <= 0) return 0;
    const pdig = normPhone(row.member_phone_digits || row.customer_phone);
    if (!pdig) return 0;
    if (db.pointTransactions.some((t) => t.tx_type === 'earn' && t.ref_id === row.order_id)) return 0;
    db.pointTransactions.unshift({
      id: Date.now(),
      phone_digits: pdig,
      member_name: row.customer_name || '',
      tx_type: 'earn',
      points: pts,
      baht_value: Math.round((pts / POINTS_PER_BAHT) * 100) / 100,
      ref_id: row.order_id,
      note: `รับแต้มจากคำสั่งซื้อ ${row.order_id} (${row.product})`,
      created_at: nowStr()
    });
    return pts;
  }

  function validateVoucher(vcode) {
    const db = ensurePointsSeeded(load());
    const clean = String(vcode || '').trim().toUpperCase();
    const v = (db.vouchers || []).find((x) => x.voucher_code === clean);
    if (!v) return { ok: false, error: `ไม่พบรหัสคูปอง ${clean} ในระบบ` };
    if (v.status !== 'active') return { ok: false, error: `คูปอง ${clean} ถูกใช้งานไปแล้ว` };
    return { ok: true, voucher: { voucherCode: v.voucher_code, title: v.title, pointsCost: v.points_cost, discountBaht: v.discount_baht, ownerName: v.member_name } };
  }

  function memberRedeemPoints(pointsCost, customTitle) {
    const digits = getMemberSessionDigits();
    if (!digits) return { ok: false, error: 'กรุณาเข้าสู่ระบบสมาชิกก่อนแลกแต้มครับ' };
    const pts = Math.round(Number(pointsCost) || 0);
    if (pts < 200 || pts % POINTS_PER_BAHT !== 0) {
      return { ok: false, error: `ระบุแต้มขั้นต่ำ 200 แต้ม และเป็นทวีคูณของ ${POINTS_PER_BAHT} แต้ม (20 แต้ม = 1 บาท)` };
    }
    const db = ensurePointsSeeded(load());
    const m = (db.members || []).find((x) => x.phone_digits === digits);
    if (!m) return { ok: false, error: 'ไม่พบบัญชีสมาชิก' };
    const curBal = db.pointTransactions.filter((t) => t.phone_digits === digits).reduce((s, t) => s + Number(t.points || 0), 0);
    if (curBal < pts) return { ok: false, error: `แต้มสะสมไม่เพียงพอ (มี ${curBal.toLocaleString('th-TH')} แต้ม)` };

    const discountBaht = Math.floor(pts / POINTS_PER_BAHT);
    const title = String(customTitle || `คูปองส่วนลดเงินสด ฿${discountBaht.toLocaleString('th-TH')} (แลก ${pts.toLocaleString('th-TH')} แต้ม)`).trim();
    const vcode = `PTS-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const ts = nowStr();
    const voucher = { voucher_code: vcode, phone_digits: digits, member_name: m.name, title, points_cost: pts, discount_baht: discountBaht, status: 'active', used_order_id: '', created_at: ts, used_at: '' };
    db.vouchers.unshift(voucher);
    db.pointTransactions.unshift({
      id: Date.now(), phone_digits: digits, member_name: m.name, tx_type: 'redeem',
      points: -pts, baht_value: discountBaht, ref_id: vcode, note: `แลก${title} (${vcode})`, created_at: ts
    });
    save(db);
    return { ok: true, voucher, availablePoints: curBal - pts };
  }

  function adminAdjustPoints(phoneDigits, points, note) {
    const pdig = normPhone(phoneDigits);
    const pts = Math.round(Number(points) || 0);
    if (!pdig || pts === 0) return { ok: false, error: 'กรุณาเลือกสมาชิกและระบุจำนวนแต้มที่ไม่ใช่ 0 ครับ' };
    const db = ensurePointsSeeded(load());
    const m = (db.members || []).find((x) => x.phone_digits === pdig);
    if (!m) return { ok: false, error: 'ไม่พบสมาชิกในระบบ' };
    db.pointTransactions.unshift({
      id: Date.now(), phone_digits: pdig, member_name: m.name,
      tx_type: pts > 0 ? 'bonus' : 'redeem',
      points: pts, baht_value: Math.round((Math.abs(pts) / POINTS_PER_BAHT) * 100) / 100,
      ref_id: `ADM-${String(Date.now()).slice(-5)}`, note: String(note || 'แอดมินปรับยอดแต้มแคมเปญ').trim(), created_at: nowStr()
    });
    save(db);
    const newBalance = db.pointTransactions.filter((t) => t.phone_digits === pdig).reduce((s, t) => s + Number(t.points || 0), 0);
    return { ok: true, phoneDigits: pdig, points: pts, newBalance };
  }

  function checkReferrerPayoutEligible(db, refCode) {
    const code = String(refCode || '').trim().toUpperCase();
    if (!code) return { eligible: false, error: '🔒 ไม่พบรหัสผู้แนะนำสำหรับออเดอร์นี้' };
    const m = (db.members || []).find((x) => x.referral_code === code);
    if (!m) {
      return { eligible: false, error: `🔒 ล็อกการโอน: ไม่พบบัญชีสมาชิกที่ลงทะเบียน KYC สำหรับรหัส ${code} กรุณาสร้างบัญชีสมาชิกและยืนยัน KYC ก่อนโอนครับ` };
    }
    if (m.kyc_status !== 'verified') {
      return { eligible: false, error: `🔒 ล็อกการโอน: ผู้แนะนำ ${m.name} (${code}) ยังไม่ผ่านการยืนยันตัวตน KYC กรุณาอนุมัติ KYC ก่อนโอนค่าคอมครับ` };
    }
    if (!String(m.bank_name || '').trim() || !String(m.bank_account_number || '').trim()) {
      return { eligible: false, error: `🔒 ล็อกการโอน: ผู้แนะนำ ${m.name} (${code}) ยังไม่ได้ผูกชื่อธนาคารและเลขที่บัญชีรับเงิน กรุณาระบุเลขบัญชีก่อนโอนครับ` };
    }
    return { eligible: true, member: m };
  }

  function updateOrder(orderId, action, extra = {}) {
    const db = load();
    const row = db.orders.find((o) => o.order_id === orderId);
    if (!row) return { ok: false, error: 'ไม่พบออเดอร์' };
    if (action === 'verify_payment') {
      row.payment_verified = 1;
      row.payment_verified_at = nowStr();
    } else if (action === 'update_shipping') {
      row.shipping_carrier = String(extra.shippingCarrier || '').trim();
      row.tracking_number = String(extra.trackingNumber || '').trim();
      row.tracking_url = String(extra.trackingUrl || '').trim();
      if (['pending', 'shipped', 'delivered'].includes(extra.orderStatus)) {
        row.order_status = extra.orderStatus;
      } else {
        row.order_status = 'shipped';
      }
      if (row.order_status === 'delivered' && row.referrer_commission_baht > 0 && row.commission_status !== 'paid') {
        row.commission_status = 'approved';
      }
    } else if (action === 'approve_delivery') {
      row.order_status = 'delivered';
      if (row.referrer_commission_baht > 0 && row.commission_status !== 'paid') row.commission_status = 'approved';
    } else if (action === 'mark_paid') {
      if (Number(row.referrer_commission_baht || 0) > 0) {
        const chk = checkReferrerPayoutEligible(db, row.referral_code);
        if (!chk.eligible) return { ok: false, code: 'PAYOUT_LOCKED_KYC_BANK', error: chk.error };
        row.commission_status = 'paid';
      }
      row.order_status = 'delivered';
      if (extra.payoutSlipData && String(extra.payoutSlipData).startsWith('data:image/')) {
        row.payout_slip_data = String(extra.payoutSlipData).slice(0, 900000);
      }
      if (extra.payoutSlipName) row.payout_slip_name = String(extra.payoutSlipName).slice(0, 120);
      if ('payoutNote' in extra) row.payout_note = String(extra.payoutNote || '').trim().slice(0, 300);
      row.payout_paid_at = nowStr();
      row.payout_failed_reason = '';
    } else if (action === 'mark_payout_failed') {
      const reason = String(extra.payoutFailedReason || '').trim().slice(0, 240) || 'เลขบัญชีธนาคารไม่ถูกต้อง / โอนไม่สำเร็จ';
      if (Number(row.referrer_commission_baht || 0) > 0) row.commission_status = 'failed';
      row.payout_failed_reason = reason;
      row.payout_paid_at = '';
    } else if (action === 'retry_payout') {
      if (Number(row.referrer_commission_baht || 0) > 0) row.commission_status = 'approved';
      row.payout_failed_reason = '';
    } else if (action === 'cancel_order') {
      row.order_status = 'cancelled';
      if (row.referrer_commission_baht > 0) row.commission_status = 'cancelled';
    }
    let pointsCredited = 0;
    if (row.order_status === 'delivered') {
      pointsCredited = creditOrderPointsDemo(db, row);
    }
    save(db);
    return {
      ok: true,
      orderId,
      orderStatus: row.order_status,
      commissionStatus: row.commission_status,
      shippingCarrier: row.shipping_carrier || '',
      trackingNumber: row.tracking_number || '',
      trackingUrl: row.tracking_url || '',
      paymentVerified: Boolean(row.payment_verified),
      paymentVerifiedAt: row.payment_verified_at || '',
      hasPayoutSlip: Boolean(row.payout_slip_data),
      payoutSlipName: row.payout_slip_name || '',
      payoutPaidAt: row.payout_paid_at || '',
      payoutNote: row.payout_note || '',
      payoutFailedReason: row.payout_failed_reason || '',
      pointsCredited
    };
  }

  function getReport() {
    const db = ensurePointsSeeded(load());
    const orders = db.orders;
    const referrers = db.referrers;
    const clicks = db.clicks;

    const active = orders.filter((o) => o.order_status !== 'cancelled');
    const refOrders = active.filter((o) => o.referral_code && !o.self_referral_blocked);
    const blocked = orders.filter((o) => o.self_referral_blocked);
    const totalClicks = clicks.length;
    const conversionRate = totalClicks > 0 ? Math.round((refOrders.length / totalClicks) * 1000) / 10 : 0;

    // Revenue calculation using current product settings
    const st = getSettings();
    const priceByBottles = {};
    (st.packages || []).forEach((pkg) => {
      const b = Number(pkg.bottles) || 1;
      const pr = Number(pkg.price) || 0;
      if (pr > 0 && !priceByBottles[b]) priceByBottles[b] = pr;
    });
    const defaultUnitPrice = priceByBottles[1] || 1200;

    function calcGross(o) {
      const b = Math.max(1, Number(o.bottles) || 1);
      const m = String(o.package_name || '').match(/฿([\d,]+)/);
      if (m) {
        const parsed = Number(m[1].replace(/,/g, ''));
        if (parsed > 0) return parsed;
      }
      if (priceByBottles[b]) return priceByBottles[b];
      return b * defaultUnitPrice;
    }

    const todayStr = nowStr().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);
    const dailyMap = {};
    const monthlyMap = {};
    const todaySales = { orders: 0, bottles: 0, grossBaht: 0, discountBaht: 0, netBaht: 0, commissionBaht: 0 };
    const monthSales = { orders: 0, bottles: 0, grossBaht: 0, discountBaht: 0, netBaht: 0, commissionBaht: 0 };
    let totalGross = 0;
    let totalNet = 0;

    orders.forEach((o) => {
      const gross = calcGross(o);
      const disc = (Number(o.coupon_discount_baht) || 0) + (Number(o.points_discount_baht) || 0);
      const net = Math.max(0, gross - disc);
      const comm = o.commission_status !== 'cancelled' ? (Number(o.referrer_commission_baht) || 0) : 0;
      o.gross_baht = gross;
      o.net_baht = net;
      if (o.order_status === 'cancelled') return;

      totalGross += gross;
      totalNet += net;
      const dayKey = String(o.created_at || '').slice(0, 10) || todayStr;
      const monKey = dayKey.slice(0, 7);

      [[dailyMap, dayKey], [monthlyMap, monKey]].forEach(([map, key]) => {
        if (!map[key]) {
          map[key] = { period: key, orders: 0, bottles: 0, grossBaht: 0, discountBaht: 0, netBaht: 0, commissionBaht: 0 };
        }
        map[key].orders += 1;
        map[key].bottles += Number(o.bottles) || 0;
        map[key].grossBaht += gross;
        map[key].discountBaht += disc;
        map[key].netBaht += net;
        map[key].commissionBaht += comm;
      });

      if (dayKey === todayStr) {
        todaySales.orders += 1;
        todaySales.bottles += Number(o.bottles) || 0;
        todaySales.grossBaht += gross;
        todaySales.discountBaht += disc;
        todaySales.netBaht += net;
        todaySales.commissionBaht += comm;
      }
      if (monKey === monthStr) {
        monthSales.orders += 1;
        monthSales.bottles += Number(o.bottles) || 0;
        monthSales.grossBaht += gross;
        monthSales.discountBaht += disc;
        monthSales.netBaht += net;
        monthSales.commissionBaht += comm;
      }
    });

    const dailySales = Object.values(dailyMap).sort((a, b) => b.period.localeCompare(a.period));
    const monthlySales = Object.values(monthlyMap).sort((a, b) => b.period.localeCompare(a.period));

    const summary = {
      totalOrders: orders.length,
      activeOrders: active.length,
      referralOrders: refOrders.length,
      organicOrders: active.filter((o) => !o.referral_code).length,
      blockedSelfReferrals: blocked.length,
      totalBottles: active.reduce((s, o) => s + o.bottles, 0),
      totalClicks,
      conversionRate,
      totalGrossSalesBaht: totalGross,
      totalNetSalesBaht: totalNet,
      totalCouponDiscountBaht: active.reduce((s, o) => s + o.coupon_discount_baht, 0),
      pendingCommissionBaht: orders.filter((o) => o.commission_status === 'pending').reduce((s, o) => s + o.referrer_commission_baht, 0),
      approvedCommissionBaht: orders.filter((o) => o.commission_status === 'approved').reduce((s, o) => s + o.referrer_commission_baht, 0),
      failedCommissionBaht: orders.filter((o) => o.commission_status === 'failed').reduce((s, o) => s + o.referrer_commission_baht, 0),
      paidCommissionBaht: orders.filter((o) => o.commission_status === 'paid').reduce((s, o) => s + o.referrer_commission_baht, 0),
      totalReferrers: referrers.length,
      todayDate: todayStr,
      currentMonth: monthStr,
      todaySales,
      monthSales
    };

    const refMap = {};
    referrers.forEach((r) => {
      refMap[r.code] = {
        code: r.code, name: r.name, contact: r.contact,
        clicks: 0, orders: 0, bottles: 0,
        pendingBaht: 0, approvedBaht: 0, failedBaht: 0, paidBaht: 0, totalEarnedBaht: 0, blockedAttempts: 0
      };
    });
    clicks.forEach((c) => {
      if (!refMap[c.referral_code]) {
        refMap[c.referral_code] = {
          code: c.referral_code, name: c.referrer_name || c.referral_code, contact: '-',
          clicks: 0, orders: 0, bottles: 0,
          pendingBaht: 0, approvedBaht: 0, failedBaht: 0, paidBaht: 0, totalEarnedBaht: 0, blockedAttempts: 0
        };
      }
      refMap[c.referral_code].clicks += 1;
    });
    orders.forEach((o) => {
      if (!o.referral_code) return;
      if (!refMap[o.referral_code]) {
        refMap[o.referral_code] = {
          code: o.referral_code, name: o.referrer_name || o.referral_code, contact: '-',
          clicks: 0, orders: 0, bottles: 0,
          pendingBaht: 0, approvedBaht: 0, failedBaht: 0, paidBaht: 0, totalEarnedBaht: 0, blockedAttempts: 0
        };
      }
      const entry = refMap[o.referral_code];
      if (o.self_referral_blocked) { entry.blockedAttempts += 1; return; }
      if (o.order_status === 'cancelled') return;
      entry.orders += 1;
      entry.bottles += o.bottles;
      if (o.commission_status === 'pending') entry.pendingBaht += o.referrer_commission_baht;
      else if (o.commission_status === 'approved') entry.approvedBaht += o.referrer_commission_baht;
      else if (o.commission_status === 'failed') entry.failedBaht += o.referrer_commission_baht;
      else if (o.commission_status === 'paid') entry.paidBaht += o.referrer_commission_baht;
      entry.totalEarnedBaht = entry.pendingBaht + entry.approvedBaht + entry.failedBaht + entry.paidBaht;
    });

    const memberByCode = {};
    (db.members || []).forEach((m) => { memberByCode[m.referral_code] = m; });

    const leaderboard = Object.values(refMap).sort((a, b) =>
      (b.totalEarnedBaht - a.totalEarnedBaht) || (b.orders - a.orders) || (b.clicks - a.clicks)
    ).map((item) => {
      const m = memberByCode[item.code];
      return {
        ...item,
        memberPhoneDigits: m ? m.phone_digits : '',
        kycStatus: m ? m.kyc_status : 'unverified',
        bankName: m ? m.bank_name : '',
        bankAccountNumber: m ? m.bank_account_number : '',
        bankAccountName: m ? m.bank_account_name : '',
        promptpay: m ? m.promptpay : ''
      };
    });

    const pointTxs = db.pointTransactions || [];
    const vouchers = db.vouchers || [];
    const ptsByMem = {};
    pointTxs.forEach((t) => { ptsByMem[t.phone_digits] = (ptsByMem[t.phone_digits] || 0) + Number(t.points || 0); });

    const enrichedMembers = (db.members || []).map((m) => {
      const mOrders = orders.filter((o) => normPhone(o.customer_phone) === m.phone_digits && o.order_status !== 'cancelled');
      const refEntry = refMap[m.referral_code];
      const safe = { ...m };
      delete safe.password_hash;
      return {
        ...safe,
        myOrdersCount: mOrders.length,
        myTotalBottles: mOrders.reduce((s, o) => s + (Number(o.bottles) || 0), 0),
        refClicks: refEntry ? refEntry.clicks : 0,
        refOrdersCount: refEntry ? refEntry.orders : 0,
        pendingBaht: refEntry ? refEntry.pendingBaht : 0,
        approvedBaht: refEntry ? refEntry.approvedBaht : 0,
        failedBaht: refEntry ? refEntry.failedBaht : 0,
        paidBaht: refEntry ? refEntry.paidBaht : 0,
        totalEarnedBaht: refEntry ? refEntry.totalEarnedBaht : 0,
        availablePoints: Math.max(0, ptsByMem[m.phone_digits] || 0),
        hasPassword: true
      };
    });

    const totalPtsEarned = pointTxs.filter((t) => t.points > 0).reduce((s, t) => s + Number(t.points), 0);
    const totalPtsRedeemed = pointTxs.filter((t) => t.points < 0).reduce((s, t) => s + Math.abs(Number(t.points)), 0);
    const circulatingPts = Math.max(0, pointTxs.reduce((s, t) => s + Number(t.points), 0));
    const pointsSummary = {
      totalEarnedPoints: totalPtsEarned,
      totalRedeemedPoints: totalPtsRedeemed,
      circulatingPoints: circulatingPts,
      liabilityBaht: Math.round((circulatingPts / POINTS_PER_BAHT) * 100) / 100,
      redeemedBaht: Math.round((totalPtsRedeemed / POINTS_PER_BAHT) * 100) / 100,
      totalVouchers: vouchers.length,
      activeVouchers: vouchers.filter((v) => v.status === 'active').length,
      usedVouchers: vouchers.filter((v) => v.status === 'used').length,
      pointsPerBaht: POINTS_PER_BAHT
    };

    return {
      ok: true,
      mode: 'static_demo',
      summary,
      salesBreakdown: { daily: dailySales, monthly: monthlySales },
      leaderboard,
      members: enrichedMembers,
      products: st.packages || [],
      orders,
      clicks,
      recentClicks: clicks.slice(0, 20),
      pointsSummary,
      pointTransactions: pointTxs,
      vouchers
    };
  }

  // --- Member Portal Static Demo Methods ---
  async function memberRegister(name, phone, password) {
    const cleanName = String(name || '').trim();
    const digits = normPhone(phone);
    if (!cleanName || digits.length < 9 || String(password || '').length < 4) {
      return { ok: false, error: 'กรุณากรอกชื่อ เบอร์โทรให้ถูกต้อง และรหัสผ่านอย่างน้อย 4 ตัวอักษร' };
    }
    const db = load();
    db.members = db.members || [];
    if (db.members.find((m) => m.phone_digits === digits)) {
      return { ok: false, error: 'เบอร์โทรนี้สมัครสมาชิกไว้แล้ว กรุณาเข้าสู่ระบบครับ' };
    }
    const existingRef = (db.referrers || []).find((r) => r.contact_digits === digits);
    const refCode = existingRef ? existingRef.code : `CHLO-${digits.slice(-4)}`;
    const hash = await sha256Hex(`${AUTH_SALT}:${password}`);
    const ts = nowStr();
    if (!existingRef) {
      db.referrers.unshift({ code: refCode, name: cleanName, contact: phone, contact_digits: digits, created_at: ts });
    }
    db.members.unshift({
      phone_digits: digits, phone_display: phone, name: cleanName, password_hash: hash, referral_code: refCode,
      kyc_status: 'unverified', kyc_full_name: '', kyc_id_masked: '', kyc_dob: '', kyc_doc_name: '',
      bank_name: '', bank_account_name: '', bank_account_number: '', promptpay: '', created_at: ts, updated_at: ts
    });
    save(db);
    setMemberSession(digits);
    return { ok: true, authenticated: true, phone, name: cleanName, referralCode: refCode };
  }

  async function memberLogin(phone, password) {
    const digits = normPhone(phone);
    if (!digits || !password) return { ok: false, error: 'กรุณากรอกเบอร์โทรศัพท์และรหัสผ่าน' };
    const db = load();
    const m = (db.members || []).find((x) => x.phone_digits === digits);
    const hash = await sha256Hex(`${AUTH_SALT}:${password}`);
    if (!m || m.password_hash !== hash) {
      return { ok: false, error: 'เบอร์โทรศัพท์หรือรหัสผ่านไม่ถูกต้อง' };
    }
    setMemberSession(digits);
    return { ok: true, authenticated: true, phone: m.phone_display, name: m.name, referralCode: m.referral_code };
  }

  function memberLogout() {
    try { sessionStorage.removeItem(MEMBER_SESSION_KEY); } catch { /* ignore */ }
    return { ok: true, authenticated: false };
  }

  function memberSaveKycBank(payload) {
    const digits = getMemberSessionDigits();
    if (!digits) return { ok: false, error: 'กรุณาเข้าสู่ระบบสมาชิกก่อนครับ' };
    const db = load();
    const m = (db.members || []).find((x) => x.phone_digits === digits);
    if (!m) return { ok: false, error: 'ไม่พบข้อมูลสมาชิก' };
    if (payload.kycFullName) m.kyc_full_name = String(payload.kycFullName).trim();
    if (payload.kycIdCard) m.kyc_id_masked = maskIdCard(payload.kycIdCard);
    if (payload.kycDob) m.kyc_dob = String(payload.kycDob).trim();
    if (payload.kycDocName) m.kyc_doc_name = String(payload.kycDocName).trim();
    m.bank_name = String(payload.bankName || '').trim();
    m.bank_account_name = String(payload.bankAccountName || '').trim();
    m.bank_account_number = String(payload.bankAccountNumber || '').trim();
    m.promptpay = String(payload.promptpay || '').trim();
    if (m.kyc_full_name && m.kyc_id_masked && (m.kyc_status === 'unverified' || m.kyc_status === 'rejected')) {
      m.kyc_status = 'pending';
    }
    m.updated_at = nowStr();
    save(db);
    return { ok: true, kycStatus: m.kyc_status, kycIdMasked: m.kyc_id_masked };
  }

  function validateAdminPassword(pw) {
    const s = String(pw || '');
    if (s.length < 6) return 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษรครับ';
    if (/\s/.test(s)) return 'รหัสผ่านต้องไม่มีช่องว่างครับ';
    return null;
  }

  async function adminCreateMember(payload) {
    const cleanName = String(payload.name || '').trim();
    const phone = String(payload.phone || '').trim();
    const digits = normPhone(phone);
    if (!cleanName || digits.length < 9) {
      return { ok: false, error: 'กรุณากรอกชื่อและเบอร์โทรศัพท์ให้ถูกต้อง (อย่างน้อย 9-10 หลัก)' };
    }
    const pwErr = validateAdminPassword(payload.password);
    if (pwErr) return { ok: false, error: pwErr };

    const db = load();
    db.members = db.members || [];
    if (db.members.find((x) => x.phone_digits === digits)) {
      return { ok: false, error: 'เบอร์โทรนี้มีบัญชีสมาชิกอยู่ในระบบแล้วครับ' };
    }
    const existingRef = (db.referrers || []).find((r) => r.contact_digits === digits);
    const refCode = existingRef ? existingRef.code : `CHLO-${digits.slice(-4)}`;
    const hash = await sha256Hex(`${AUTH_SALT}:${payload.password}`);
    const ts = nowStr();
    if (!existingRef) {
      db.referrers.unshift({ code: refCode, name: cleanName, contact: phone, contact_digits: digits, created_at: ts });
    }
    const kycStatus = ['verified', 'pending', 'rejected', 'unverified'].includes(payload.kycStatus) ? payload.kycStatus : 'unverified';
    db.members.unshift({
      phone_digits: digits,
      phone_display: phone,
      name: cleanName,
      password_hash: hash,
      referral_code: refCode,
      kyc_status: kycStatus,
      kyc_full_name: String(payload.kycFullName || '').trim(),
      kyc_id_masked: '',
      kyc_dob: '',
      kyc_doc_name: '',
      bank_name: String(payload.bankName || '').trim(),
      bank_account_name: String(payload.bankAccountName || '').trim(),
      bank_account_number: String(payload.bankAccountNumber || '').trim(),
      promptpay: String(payload.promptpay || phone).trim(),
      created_at: ts,
      updated_at: ts
    });
    save(db);
    return { ok: true, phoneDigits: digits, referralCode: refCode, name: cleanName };
  }

  async function adminUpdateMember(phoneDigits, payload) {
    const db = load();
    const digits = normPhone(phoneDigits);
    const m = (db.members || []).find((x) => x.phone_digits === digits);
    if (!m) return { ok: false, error: 'ไม่พบข้อมูลสมาชิก' };

    if ('name' in payload) {
      const n = String(payload.name || '').trim();
      if (!n) return { ok: false, error: 'ชื่อสมาชิกต้องไม่เป็นค่าว่าง' };
      m.name = n;
      const refRow = (db.referrers || []).find((r) => r.code === m.referral_code);
      if (refRow) refRow.name = n;
    }
    if ('kycStatus' in payload) {
      if (!['verified', 'pending', 'rejected', 'unverified'].includes(payload.kycStatus)) {
        return { ok: false, error: 'Invalid KYC status' };
      }
      m.kyc_status = payload.kycStatus;
    }
    if ('kycFullName' in payload) m.kyc_full_name = String(payload.kycFullName || '').trim();
    if ('kycDob' in payload) m.kyc_dob = String(payload.kycDob || '').trim();
    if ('bankName' in payload) m.bank_name = String(payload.bankName || '').trim();
    if ('bankAccountName' in payload) m.bank_account_name = String(payload.bankAccountName || '').trim();
    if ('bankAccountNumber' in payload) m.bank_account_number = String(payload.bankAccountNumber || '').trim();
    if ('promptpay' in payload) m.promptpay = String(payload.promptpay || '').trim();

    let passwordReset = false;
    if ('newPassword' in payload && payload.newPassword !== undefined && payload.newPassword !== null) {
      const pwErr = validateAdminPassword(payload.newPassword);
      if (pwErr) return { ok: false, error: pwErr };
      m.password_hash = await sha256Hex(`${AUTH_SALT}:${payload.newPassword}`);
      passwordReset = true;
      try {
        if (getMemberSessionDigits() === digits) {
          sessionStorage.removeItem(MEMBER_SESSION_KEY);
        }
      } catch { /* ignore */ }
    }
    m.updated_at = nowStr();
    save(db);
    return { ok: true, phoneDigits: m.phone_digits, kycStatus: m.kyc_status, passwordReset };
  }

  function adminUpdateMemberKyc(phoneDigits, kycStatus) {
    const db = load();
    const m = (db.members || []).find((x) => x.phone_digits === normPhone(phoneDigits));
    if (!m) return { ok: false, error: 'ไม่พบข้อมูลสมาชิก' };
    m.kyc_status = kycStatus;
    m.updated_at = nowStr();
    save(db);
    return { ok: true, phoneDigits: m.phone_digits, kycStatus };
  }

  function getMemberMe() {
    const digits = getMemberSessionDigits();
    if (!digits) return { ok: true, authenticated: false };
    const db = ensurePointsSeeded(load());
    const m = (db.members || []).find((x) => x.phone_digits === digits);
    if (!m) return { ok: true, authenticated: false };

    const st = getSettings();
    const priceByBottles = {};
    (st.packages || []).forEach((pkg) => {
      const b = Number(pkg.bottles) || 1;
      const pr = Number(pkg.price) || 0;
      if (pr > 0 && !priceByBottles[b]) priceByBottles[b] = pr;
    });
    const defaultUnit = priceByBottles[1] || 1200;

    const myOrders = [];
    const commissions = [];
    const commDaily = {};
    (db.orders || []).forEach((o) => {
      const b = Math.max(1, Number(o.bottles) || 1);
      const gross = priceByBottles[b] || (b * defaultUnit);
      const disc = Number(o.coupon_discount_baht) || 0;
      const enriched = { ...o, gross_baht: gross, net_baht: Math.max(0, gross - disc) };
      const ownerDig = normPhone(o.member_phone_digits || '');
      if (ownerDig ? ownerDig === digits : normPhone(o.customer_phone) === digits) myOrders.push(enriched);
      if (o.referral_code === m.referral_code && !o.self_referral_blocked) {
        const c = {
          orderId: o.order_id, createdAt: o.created_at, friendName: maskFriendName(o.customer_name),
          bottles: o.bottles, packageName: o.package_name, commissionBaht: Number(o.referrer_commission_baht) || 0,
          orderStatus: o.order_status, commissionStatus: o.commission_status,
          payoutSlipData: o.payout_slip_data || '',
          payoutSlipName: o.payout_slip_name || '',
          payoutPaidAt: o.payout_paid_at || '',
          payoutNote: o.payout_note || '',
          payoutFailedReason: o.payout_failed_reason || ''
        };
        commissions.push(c);
        if (o.order_status !== 'cancelled') {
          const day = String(o.created_at || '').slice(0, 10);
          commDaily[day] = (commDaily[day] || 0) + c.commissionBaht;
        }
      }
    });

    const clicks = (db.clicks || []).filter((c) => c.referral_code === m.referral_code);
    const activeRef = commissions.filter((c) => c.orderStatus !== 'cancelled');
    const pendingComm = commissions.filter((c) => c.commissionStatus === 'pending').reduce((s, c) => s + c.commissionBaht, 0);
    const approvedComm = commissions.filter((c) => c.commissionStatus === 'approved').reduce((s, c) => s + c.commissionBaht, 0);
    const failedComm = commissions.filter((c) => c.commissionStatus === 'failed').reduce((s, c) => s + c.commissionBaht, 0);
    const paidComm = commissions.filter((c) => c.commissionStatus === 'paid').reduce((s, c) => s + c.commissionBaht, 0);

    const memTxs = (db.pointTransactions || []).filter((t) => t.phone_digits === digits);
    const memVouchers = (db.vouchers || []).filter((v) => v.phone_digits === digits);
    const earnedPts = memTxs.filter((t) => t.points > 0).reduce((s, t) => s + Number(t.points), 0);
    const redeemedPts = memTxs.filter((t) => t.points < 0).reduce((s, t) => s + Math.abs(Number(t.points)), 0);
    const availPts = Math.max(0, memTxs.reduce((s, t) => s + Number(t.points), 0));
    const pendingPts = myOrders.filter((o) => o.order_status === 'pending' || o.order_status === 'shipped').reduce((s, o) => s + (Number(o.points_earned) || 0), 0);

    return {
      ok: true,
      authenticated: true,
      member: {
        phone: m.phone_display, phoneDigits: m.phone_digits, name: m.name, referralCode: m.referral_code,
        kycStatus: m.kyc_status, kycFullName: m.kyc_full_name, kycIdMasked: m.kyc_id_masked,
        kycDob: m.kyc_dob, kycDocName: m.kyc_doc_name, bankName: m.bank_name,
        bankAccountName: m.bank_account_name, bankAccountNumber: m.bank_account_number,
        promptpay: m.promptpay, updatedAt: m.updated_at
      },
      summary: {
        myOrdersCount: myOrders.length,
        myTotalBottles: myOrders.filter((o) => o.order_status !== 'cancelled').reduce((s, o) => s + o.bottles, 0),
        myShippingCount: myOrders.filter((o) => o.order_status === 'shipped').length,
        refClicks: clicks.length,
        refOrdersCount: activeRef.length,
        conversionRate: clicks.length > 0 ? Math.round((activeRef.length / clicks.length) * 1000) / 10 : 0,
        pendingCommBaht: pendingComm,
        approvedCommBaht: approvedComm,
        failedCommBaht: failedComm,
        paidCommBaht: paidComm,
        totalEarnedBaht: pendingComm + approvedComm + failedComm + paidComm,
        discountPerBottle: st.discountPerBottle,
        commissionPerBottle: st.commissionPerBottle
      },
      myOrders,
      commissions,
      commissionDaily: Object.entries(commDaily).sort((a, b) => a[0].localeCompare(b[0])).map(([period, amount]) => ({ period, amount })),
      pointsSummary: {
        availablePoints: availPts,
        availableBaht: Math.round((availPts / POINTS_PER_BAHT) * 100) / 100,
        pendingPoints: pendingPts,
        totalEarnedPoints: earnedPts,
        totalRedeemedPoints: redeemedPts,
        pointsPerBaht: POINTS_PER_BAHT,
        stampUnitPoints: STAMP_UNIT_POINTS,
        stampTarget: STAMP_TARGET,
        stampCount: Math.min(STAMP_TARGET, Math.floor(availPts / STAMP_UNIT_POINTS)),
        stampsReadySets: Math.floor(availPts / (STAMP_UNIT_POINTS * STAMP_TARGET))
      },
      pointTransactions: memTxs,
      vouchers: memVouchers
    };
  }

  function exportCsv() {
    const db = load();
    const header = ['order_id', 'created_at', 'customer_name', 'customer_phone', 'package_name', 'bottles', 'payment_method', 'referral_code', 'referrer_name', 'coupon_discount_baht', 'referrer_commission_baht', 'self_referral_blocked', 'order_status', 'commission_status', 'shipping_carrier', 'tracking_number', 'tracking_url', 'has_payment_slip', 'payment_verified', 'payment_verified_at'];
    const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = db.orders.map((r) => [
      r.order_id, r.created_at, r.customer_name, r.customer_phone, r.package_name, r.bottles,
      r.payment_method, r.referral_code || '', r.referrer_name || '', r.coupon_discount_baht,
      r.referrer_commission_baht, r.self_referral_blocked, r.order_status, r.commission_status,
      r.shipping_carrier || '', r.tracking_number || '', r.tracking_url || '',
      r.payment_slip_data ? 'yes' : 'no', r.payment_verified ? 'verified' : 'unverified', r.payment_verified_at || ''
    ].map(escCsv).join(','));
    const csv = '\ufeff' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'synergy_referral_orders.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function adminBulkImportProducts(items, stockMode = 'replace') {
    if (!Array.isArray(items) || !items.length) {
      return { ok: false, error: 'ไม่มีรายการสินค้าสำหรับนำเข้า' };
    }
    const st = getSettings();
    const cats = Array.isArray(st.categories) ? [...st.categories] : [...DEFAULT_SETTINGS.categories];
    const pkgs = Array.isArray(st.packages) ? st.packages.map((p) => ({ ...p })) : [];
    const bySku = {};
    pkgs.forEach((p) => {
      const k = String(p.sku || '').trim().toUpperCase();
      if (k) bySku[k] = p;
    });

    let created = 0, updated = 0, skipped = 0;
    items.forEach((raw, idx) => {
      if (!raw || typeof raw !== 'object') { skipped += 1; return; }
      const name = String(raw.name || '').trim();
      let sku = String(raw.sku || '').trim().toUpperCase();
      if (!name && !sku) { skipped += 1; return; }
      if (!sku) sku = `SYN-IMP-${String(Date.now()).slice(-4)}-${String(idx + 1).padStart(2, '0')}`;

      const cat = String(raw.category || cats[0] || 'สินค้าทั่วไป').trim();
      if (cat && !cats.includes(cat)) cats.push(cat);

      const price = Math.max(0, Math.round(Number(raw.price) || 0));
      const comparePrice = Math.max(0, Math.round(Number(raw.comparePrice) || 0));
      const discountBaht = Math.max(0, Math.round(Number(raw.discountBaht ?? 100) || 0));
      const commissionBaht = Math.max(0, Math.round(Number(raw.commissionBaht ?? 100) || 0));
      const stockIn = Math.max(0, Math.round(Number(raw.stock ?? 20) || 0));
      const minStock = Math.max(0, Math.round(Number(raw.minStock ?? 10) || 0));
      const bottles = Math.max(1, Math.round(Number(raw.bottles) || 1));
      const unitLabel = String(raw.unitLabel || `${bottles} ชิ้น/กล่อง`).trim();
      const sub = String(raw.sub || '').trim();
      const badge = String(raw.badge || '').trim();
      const image = String(raw.image || '').trim() || '300788_0.jpg';
      const status = raw.status === 'hidden' ? 'hidden' : 'active';

      if (bySku[sku]) {
        const t = bySku[sku];
        if (name) t.name = name;
        if (cat) t.category = cat;
        if (price > 0) t.price = price;
        if (comparePrice > 0) t.comparePrice = comparePrice;
        if (raw.discountBaht !== undefined) t.discountBaht = discountBaht;
        if (raw.commissionBaht !== undefined) t.commissionBaht = commissionBaht;
        t.stock = stockMode === 'add' ? Math.max(0, Number(t.stock) || 0) + stockIn : stockIn;
        t.minStock = minStock;
        if (raw.unitLabel) t.unitLabel = unitLabel;
        if (sub) t.sub = sub;
        if (badge) t.badge = badge;
        if (raw.image) t.image = image;
        t.status = status;
        updated += 1;
      } else {
        const nextItem = {
          id: `prod-imp-${Date.now()}-${idx + 1}`,
          sku, category: cat, bottles, unitLabel,
          name: name || `สินค้า ${sku}`,
          sub, price, comparePrice, discountBaht, commissionBaht, stock: stockIn, minStock, status, badge, image
        };
        pkgs.push(nextItem);
        bySku[sku] = nextItem;
        created += 1;
      }
    });

    const saved = saveSettings({ ...st, categories: cats, packages: pkgs });
    return { ok: true, created, updated, skipped, totalProducts: pkgs.length, settings: saved.settings };
  }

  function adminUpdateStock(prodId, payload) {
    const st = getSettings();
    const target = (st.packages || []).find((p) => String(p.id) === String(prodId));
    if (!target) return { ok: false, error: 'ไม่พบสินค้าที่ต้องการแก้ไขสต็อก' };
    if ('stock' in payload) target.stock = Math.max(0, Number(payload.stock) || 0);
    if ('minStock' in payload) target.minStock = Math.max(0, Number(payload.minStock) || 0);
    if ('status' in payload && ['active', 'hidden'].includes(payload.status)) target.status = payload.status;
    saveSettings(st);
    return { ok: true, product: target };
  }

  function payAllApprovedForReferrer(code, extra = {}) {
    const clean = String(code || '').trim().toUpperCase();
    const db = load();
    const chk = checkReferrerPayoutEligible(db, clean);
    if (!chk.eligible) return { ok: false, code: 'PAYOUT_LOCKED_KYC_BANK', error: chk.error };
    const paidAt = nowStr();
    let paidOrders = 0;
    (db.orders || []).forEach((o) => {
      if (o.referral_code === clean && (o.commission_status === 'approved' || o.commission_status === 'failed') && !o.self_referral_blocked) {
        o.commission_status = 'paid';
        o.order_status = 'delivered';
        o.payout_paid_at = paidAt;
        o.payout_failed_reason = '';
        if (extra.payoutSlipData && String(extra.payoutSlipData).startsWith('data:image/')) {
          o.payout_slip_data = String(extra.payoutSlipData).slice(0, 900000);
        }
        if (extra.payoutSlipName) o.payout_slip_name = String(extra.payoutSlipName).slice(0, 120);
        if (extra.payoutNote) o.payout_note = String(extra.payoutNote).trim().slice(0, 300);
        paidOrders += 1;
      }
    });
    save(db);
    return { ok: true, code: clean, paidOrders, payoutPaidAt: paidAt };
  }

  return {
    upsertReferrer, trackClick, createOrder, updateOrder, getReport, exportCsv, payAllApprovedForReferrer, adminUpdateStock, adminBulkImportProducts,
    validateVoucher, memberRedeemPoints, adminAdjustPoints,
    getSettings, saveSettings, resetSettings, login, logout, getAuth,
    memberRegister, memberLogin, memberLogout, memberSaveKycBank, adminUpdateMemberKyc, adminCreateMember, adminUpdateMember, getMemberMe
  };
})();
