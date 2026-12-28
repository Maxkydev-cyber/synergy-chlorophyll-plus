/**
 * Static Demo Mode Store (localStorage fallback when no Python/SQLite backend is running).
 * Keeps the Sales Page + Referral Engine + Admin Report Dashboard + CSV Export 100% interactive
 * on free static hosts (Netlify Drop, GitHub Pages, Vercel, Firebase Hosting).
 */
window.SynergyDemoStore = (function () {
  const KEY = 'synergy_chlo_static_db_v2';
  const SETTINGS_KEY = 'synergy_chlo_settings_v2';
  const AUTH_SESSION_KEY = 'synergy_chlo_admin_auth_v1';
  const AUTH_SALT = 'synergy-pabop-2026';
  const ADMIN_USER = 'admin';
  const ADMIN_HASH = 'bc7c3e8c18782d241a3825fa7197ba92c597b619e150c354c0fc39e6b01935cc';

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  async function login(username, password) {
    const u = String(username || '').trim();
    const p = String(password || '');
    if (u !== ADMIN_USER) return { ok: false, error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
    const hash = await sha256Hex(`${AUTH_SALT}:${p}`);
    if (hash !== ADMIN_HASH) return { ok: false, error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' };
    try {
      sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ username: u, loggedInAt: Date.now() }));
    } catch { /* ignore */ }
    return { ok: true, authenticated: true, username: u };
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
          return { ok: true, authenticated: true, username: parsed.username };
        }
      }
    } catch { /* ignore */ }
    return { ok: true, authenticated: false, username: null };
  }
  const DEFAULT_SETTINGS = {
    productName: 'Synergy Chlorophyll Plus',
    productSubtitle: 'คลอโรฟิลล์ พลัส ตราซินเนอร์จี (730 มล.)',
    topBarNote: 'ผลิตจากโรงงาน Synergy สหรัฐอเมริกา • อย. 10-3-03142-1-0023',
    discountPerBottle: 100,
    commissionPerBottle: 100,
    packages: [
      { id: 'pkg-1', bottles: 1, unitLabel: '1 ขวด • 730 มล. (~146 แก้ว)', name: 'ชุดเริ่มต้นดูแลสุขภาพ', sub: 'เหมาะสำหรับผู้เริ่มทดลองดูแลสมดุลร่างกาย', price: 1200, badge: '', image: '' },
      { id: 'pkg-2', bottles: 2, unitLabel: '2 ขวด • 1,460 มล. (~292 แก้ว)', name: 'ชุดดูแลต่อเนื่องสุดคุ้ม', sub: 'ยอดนิยมสำหรับลูกค้าประจำและคู่รัก', price: 2200, badge: 'ขายดีแนะนำ', image: '' },
      { id: 'pkg-3', bottles: 3, unitLabel: '3 ขวด • 2,190 มล. (~438 แก้ว)', name: 'ชุดครอบครัวสุขภาพดี', sub: 'คุ้มค่าที่สุด ดื่มสดชื่นได้ทั้งครอบครัว', price: 3000, badge: '', image: '' },
      { id: 'pkg-4', bottles: 5, unitLabel: '5 ขวด • 3,650 มล. (~730 แก้ว)', name: 'ชุดโปรองค์กร / ออฟฟิศ (5 ขวด)', sub: 'ประหยัดสุดสำหรับแชร์ดื่มในออฟฟิศหรือตัวแทนเริ่มต้น', price: 5490, badge: 'สุดคุ้ม VIP', image: '' },
      { id: 'pkg-5', bottles: 2, unitLabel: '2 ขวด • 1,460 มล. + แก้วเชค', name: 'ชุดของขวัญสุขภาพดี (2 ขวด + แก้วเชค)', sub: 'จัดเซตพร้อมแก้วเชคพกพา เหมาะซื้อเป็นของขวัญให้ผู้ใหญ่', price: 2390, badge: 'สินค้าใหม่', image: '' }
    ]
  };

  function getSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_SETTINGS,
          ...parsed,
          packages: (Array.isArray(parsed.packages) && parsed.packages.length >= 1)
            ? parsed.packages
            : DEFAULT_SETTINGS.packages
        };
      }
    } catch { /* ignore */ }
    return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  }

  function saveSettings(next) {
    const cleanPkgs = (Array.isArray(next.packages) && next.packages.length >= 1)
      ? next.packages.map((p, idx) => ({
          id: p.id || `pkg-${idx + 1}-${Date.now()}`,
          bottles: Math.max(1, Number(p.bottles) || 1),
          unitLabel: p.unitLabel || `${Math.max(1, Number(p.bottles) || 1)} ขวด`,
          name: String(p.name || 'สินค้าใหม่').trim(),
          sub: String(p.sub || '').trim(),
          price: Math.max(0, Number(p.price) || 0),
          badge: String(p.badge || '').trim(),
          image: String(p.image || '').trim()
        }))
      : getSettings().packages;
    const merged = {
      ...getSettings(),
      ...next,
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
      referrers: [
        { code: 'CHLO-4567', name: 'คุณนัท', contact: '089-123-4567', contact_digits: '0891234567', created_at: '2026-12-28 16:20:00' },
        { code: 'CHLO-3344', name: 'คุณเจ', contact: '084-222-3344', contact_digits: '0842223344', created_at: '2026-12-28 18:10:00' },
        { code: 'CHLO-8899', name: 'คุณแพรว', contact: '082-555-8899', contact_digits: '0825558899', created_at: '2026-12-28 16:21:00' }
      ],
      clicks: [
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

    if (refCode) {
      const refRow = db.referrers.find((r) => r.code === refCode);
      if (refRow) {
        refName = refRow.name;
        const custDigits = normPhone(payload.customerPhone);
        if (custDigits && refRow.contact_digits && custDigits === refRow.contact_digits) {
          blocked = 1;
        }
      }
    }

    const st = getSettings();
    const discount = refCode && !blocked ? bottles * st.discountPerBottle : 0;
    const commission = refCode && !blocked ? bottles * st.commissionPerBottle : 0;
    const commStatus = refCode ? (blocked ? 'blocked_self_ref' : 'pending') : 'none';
    const orderId = `ORD-${String(Date.now()).slice(-6)}`;
    const createdAt = nowStr();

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
      created_at: createdAt
    });
    save(db);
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
      createdAt
    };
  }

  function updateOrder(orderId, action, extra = {}) {
    const db = load();
    const row = db.orders.find((o) => o.order_id === orderId);
    if (!row) return { ok: false, error: 'ไม่พบออเดอร์' };
    if (action === 'update_shipping') {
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
      row.order_status = 'delivered';
      if (row.referrer_commission_baht > 0) row.commission_status = 'paid';
    } else if (action === 'cancel_order') {
      row.order_status = 'cancelled';
      if (row.referrer_commission_baht > 0) row.commission_status = 'cancelled';
    }
    save(db);
    return {
      ok: true,
      orderId,
      orderStatus: row.order_status,
      commissionStatus: row.commission_status,
      shippingCarrier: row.shipping_carrier || '',
      trackingNumber: row.tracking_number || '',
      trackingUrl: row.tracking_url || ''
    };
  }

  function getReport() {
    const db = load();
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
      const disc = Number(o.coupon_discount_baht) || 0;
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
        pendingBaht: 0, approvedBaht: 0, paidBaht: 0, totalEarnedBaht: 0, blockedAttempts: 0
      };
    });
    clicks.forEach((c) => {
      if (!refMap[c.referral_code]) {
        refMap[c.referral_code] = {
          code: c.referral_code, name: c.referrer_name || c.referral_code, contact: '-',
          clicks: 0, orders: 0, bottles: 0,
          pendingBaht: 0, approvedBaht: 0, paidBaht: 0, totalEarnedBaht: 0, blockedAttempts: 0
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
          pendingBaht: 0, approvedBaht: 0, paidBaht: 0, totalEarnedBaht: 0, blockedAttempts: 0
        };
      }
      const entry = refMap[o.referral_code];
      if (o.self_referral_blocked) { entry.blockedAttempts += 1; return; }
      if (o.order_status === 'cancelled') return;
      entry.orders += 1;
      entry.bottles += o.bottles;
      if (o.commission_status === 'pending') entry.pendingBaht += o.referrer_commission_baht;
      else if (o.commission_status === 'approved') entry.approvedBaht += o.referrer_commission_baht;
      else if (o.commission_status === 'paid') entry.paidBaht += o.referrer_commission_baht;
      entry.totalEarnedBaht = entry.pendingBaht + entry.approvedBaht + entry.paidBaht;
    });

    const leaderboard = Object.values(refMap).sort((a, b) =>
      (b.totalEarnedBaht - a.totalEarnedBaht) || (b.orders - a.orders) || (b.clicks - a.clicks)
    );

    return {
      ok: true,
      mode: 'static_demo',
      summary,
      salesBreakdown: { daily: dailySales, monthly: monthlySales },
      leaderboard,
      orders,
      recentClicks: clicks.slice(0, 20)
    };
  }

  function exportCsv() {
    const db = load();
    const header = ['order_id', 'created_at', 'customer_name', 'customer_phone', 'package_name', 'bottles', 'payment_method', 'referral_code', 'referrer_name', 'coupon_discount_baht', 'referrer_commission_baht', 'self_referral_blocked', 'order_status', 'commission_status', 'shipping_carrier', 'tracking_number', 'tracking_url'];
    const escCsv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = db.orders.map((r) => [
      r.order_id, r.created_at, r.customer_name, r.customer_phone, r.package_name, r.bottles,
      r.payment_method, r.referral_code || '', r.referrer_name || '', r.coupon_discount_baht,
      r.referrer_commission_baht, r.self_referral_blocked, r.order_status, r.commission_status,
      r.shipping_carrier || '', r.tracking_number || '', r.tracking_url || ''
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

  return { upsertReferrer, trackClick, createOrder, updateOrder, getReport, exportCsv, getSettings, saveSettings, resetSettings, login, logout, getAuth };
})();
