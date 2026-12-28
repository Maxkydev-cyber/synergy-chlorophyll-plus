/**
 * Luxury Department-Store VIP Gift Voucher Card Generator (HTML5 Canvas 1200x675)
 * Shared by index.html and member.html so every referrer gets a personalized,
 * embossed emerald-and-gold voucher card ready to download or share into LINE.
 */
window.SynergyVoucherCard = (function () {
  let cachedImg = null;
  let imgPromise = null;

  function loadProductImage(src = '300788_0.jpg') {
    if (cachedImg) return Promise.resolve(cachedImg);
    if (imgPromise) return imgPromise;
    imgPromise = new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedImg = img;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
    return imgPromise;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  async function renderToCanvas(canvas, opts = {}) {
    if (!canvas) return;
    const owner = String(opts.owner || 'สมาชิก Synergy').trim();
    const code = String(opts.code || 'CHLO-DEMO100').trim().toUpperCase();
    const discount = Math.max(0, Number(opts.discountPerBottle ?? 100) || 100);
    const maxDisc = discount * 5;

    const W = 1200;
    const H = 675;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
      }
    } catch { /* ignore */ }

    const img = await loadProductImage(opts.imageSrc || '300788_0.jpg');

    // 1. Deep Emerald Silk Background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#041a0f');
    bgGrad.addColorStop(0.5, '#0b3c24');
    bgGrad.addColorStop(1, '#04170e');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle golden ambient glow
    const glow1 = ctx.createRadialGradient(220, 140, 20, 220, 140, 420);
    glow1.addColorStop(0, 'rgba(244, 211, 126, 0.24)');
    glow1.addColorStop(1, 'rgba(244, 211, 126, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    const glow2 = ctx.createRadialGradient(980, 560, 20, 980, 560, 440);
    glow2.addColorStop(0, 'rgba(47, 176, 106, 0.24)');
    glow2.addColorStop(1, 'rgba(47, 176, 106, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // Subtle luxury diamond crosshatch lines
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 214, 138, 0.045)';
    ctx.lineWidth = 1;
    for (let i = -H; i < W + H; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + H, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, H);
      ctx.lineTo(i + H, 0);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Outer Luxury Voucher Card
    const pad = 28;
    const vx = pad;
    const vy = pad;
    const vw = W - pad * 2;
    const vh = H - pad * 2;

    const cardGrad = ctx.createLinearGradient(vx, vy, vx + vw, vy + vh);
    cardGrad.addColorStop(0, '#072a19');
    cardGrad.addColorStop(0.55, '#0e462a');
    cardGrad.addColorStop(1, '#062013');

    ctx.save();
    roundRectPath(ctx, vx, vy, vw, vh, 26);
    ctx.fillStyle = cardGrad;
    ctx.fill();

    // Outer metallic gold border
    const goldStroke = ctx.createLinearGradient(vx, vy, vx + vw, vy + vh);
    goldStroke.addColorStop(0, '#fae4a5');
    goldStroke.addColorStop(0.35, '#c6902b');
    goldStroke.addColorStop(0.65, '#f7db8e');
    goldStroke.addColorStop(1, '#b57e1e');
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = goldStroke;
    ctx.stroke();

    // Inner hairline filigree frame
    roundRectPath(ctx, vx + 14, vy + 14, vw - 28, vh - 28, 18);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(245, 214, 135, 0.45)';
    ctx.stroke();
    ctx.restore();

    // Luxury Corner Brackets
    function drawCorner(cx, cy, dx, dy) {
      ctx.save();
      ctx.strokeStyle = '#f5d787';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * 22);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * 22, cy);
      ctx.stroke();
      ctx.restore();
    }
    drawCorner(vx + 26, vy + 26, 1, 1);
    drawCorner(vx + vw - 26, vy + 26, -1, 1);
    drawCorner(vx + 26, vy + vh - 26, 1, -1);
    drawCorner(vx + vw - 26, vy + vh - 26, -1, -1);

    // Perforated Divider Line between Left Photo & Right Voucher Copy
    const splitX = 432;
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(244, 214, 138, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(splitX, vy + 24);
    ctx.lineTo(splitX, vy + vh - 24);
    ctx.stroke();
    ctx.restore();

    // Left Column: Brand Crest + Gold-Framed Product Photo + FDA Tag
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f4d88c';
    ctx.font = '700 15px "Prompt", "Noto Sans Thai", sans-serif';
    ctx.fillText('SYNERGY • EXCLUSIVE PRIVILEGE', 230, 88);

    const fx = 76, fy = 152, fw = 308, fh = 308;
    roundRectPath(ctx, fx - 7, fy - 7, fw + 14, fh + 14, 22);
    ctx.fillStyle = goldStroke;
    ctx.fill();

    if (img) {
      ctx.save();
      roundRectPath(ctx, fx, fy, fw, fh, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.clip();
      const ratio = Math.min(fw / img.width, fh / img.height);
      const dw = img.width * ratio;
      const dh = img.height * ratio;
      ctx.drawImage(img, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
      ctx.restore();
    } else {
      roundRectPath(ctx, fx, fy, fw, fh, 16);
      ctx.fillStyle = '#125332';
      ctx.fill();
    }

    // FDA Pill under photo
    roundRectPath(ctx, 68, 504, 324, 42, 21);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 214, 135, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#eaf7ef';
    ctx.font = '600 15px "Prompt", "Noto Sans Thai", sans-serif';
    ctx.fillText('🇺🇸 Made in USA • อย. 10-3-03142-1-0023', 230, 531);
    ctx.restore();

    // Right Column: Luxury VIP Gift Voucher Typography
    const rx = 476;
    const rw = W - rx - 66;

    // VIP Badge Pill
    ctx.save();
    roundRectPath(ctx, rx, 72, 392, 40, 20);
    ctx.fillStyle = 'rgba(247, 217, 137, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 214, 135, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#fce5a2';
    ctx.font = '700 15px "Prompt", "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('✦  VIP GIFT VOUCHER • คูปองส่วนลดพิเศษ  ✦', rx + 20, 98);

    // Personalized Inviter Line
    ctx.fillStyle = '#e6f6ec';
    ctx.font = '600 26px "Prompt", "Noto Sans Thai", sans-serif';
    const inviterText = `คำเชิญพิเศษจาก ${owner}`;
    ctx.fillText(inviterText.length > 34 ? `${inviterText.slice(0, 33)}…` : inviterText, rx, 160);

    // Giant Metallic Gold Discount Headline
    const goldTextGrad = ctx.createLinearGradient(rx, 175, rx, 275);
    goldTextGrad.addColorStop(0, '#fff7d6');
    goldTextGrad.addColorStop(0.5, '#f5d278');
    goldTextGrad.addColorStop(1, '#c98d24');
    ctx.fillStyle = goldTextGrad;
    ctx.font = '800 64px "Prompt", "Noto Sans Thai", sans-serif';
    ctx.fillText(`ลดทันที ฿${discount.toLocaleString('th-TH')} / ขวด`, rx, 242);

    // Product Subtitle
    ctx.fillStyle = '#9be8bc';
    ctx.font = '600 21px "Prompt", "Noto Sans Thai", sans-serif';
    ctx.fillText(`Synergy Chlorophyll Plus (730 มล.) • ชุด 5 ขวด ลดสูงสุด ฿${maxDisc.toLocaleString('th-TH')}`, rx, 294);

    // Embossed Voucher Code Ticket Box
    const boxY = 326;
    const boxH = 128;
    roundRectPath(ctx, rx, boxY, rw, boxH, 18);
    ctx.fillStyle = 'rgba(4, 22, 13, 0.72)';
    ctx.fill();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#f3d17b';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#b9e3cb';
    ctx.font = '600 16px "Prompt", "Noto Sans Thai", sans-serif';
    ctx.fillText('รหัสคูปองส่วนลดส่วนตัว (กดลิงก์รับสิทธิ์อัตโนมัติ)', rx + 24, boxY + 38);

    ctx.fillStyle = '#ffe599';
    ctx.font = '800 46px "Prompt", monospace';
    ctx.fillText(code, rx + 24, boxY + 98);

    // Right gold stamp inside code box
    roundRectPath(ctx, rx + rw - 178, boxY + 38, 154, 52, 12);
    ctx.fillStyle = goldStroke;
    ctx.fill();
    ctx.fillStyle = '#072214';
    ctx.textAlign = 'center';
    ctx.font = '800 18px "Prompt", "Noto Sans Thai", sans-serif';
    ctx.fillText('ใช้สิทธิ์ทันที →', rx + rw - 101, boxY + 71);

    // Trust Badges + 30-Day Note Footer
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d3eee0';
    ctx.font = '500 17px "Noto Sans Thai", sans-serif';
    ctx.fillText('✓ ละลายน้ำ 100% หอมกลิ่นเปปเปอร์มินท์ • 1 ขวดชงได้ ~146 แก้ว', rx, 504);
    ctx.fillText('✓ มาตรฐาน GMP • TGA • HALAL • จำสิทธิ์คูปองในเครื่องนาน 30 วัน', rx, 536);

    // Bottom Luxury Gold Accent Bar
    ctx.fillStyle = 'rgba(244, 214, 138, 0.25)';
    ctx.fillRect(rx, 562, rw, 1.5);
    ctx.fillStyle = '#f4d88c';
    ctx.font = '600 15px "Prompt", "Noto Sans Thai", sans-serif';
    ctx.fillText('กดลิงก์ที่ส่งมาพร้อมการ์ดนี้ เพื่อรับส่วนลดอัตโนมัติในหน้าสั่งซื้อได้เลยครับ', rx, 594);
    ctx.restore();

    // Ticket Side Scallop Notches (painted last for clean cutout look)
    [vx, vx + vw].forEach((nx) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(nx, H / 2, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#04190f';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#e5bf69';
      ctx.stroke();
      ctx.restore();
    });
  }

  function downloadCanvas(canvas, code) {
    if (!canvas) return false;
    try {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `VIP-Voucher-${String(code || 'SYNERGY').toUpperCase()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return true;
    } catch {
      return false;
    }
  }

  async function shareCardToLine(canvas, { code, message, onToast }) {
    // 1. On mobile devices supporting Web Share API with image files, share the gorgeous PNG voucher card + text directly into LINE!
    if (canvas && navigator.share && navigator.canShare) {
      try {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          const file = new File([blob], `VIP-Voucher-${String(code || 'SYNERGY').toUpperCase()}.png`, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `VIP Gift Voucher ลดทันที ฿100/ขวด (${code})`,
              text: message,
              files: [file]
            });
            if (onToast) onToast('แชร์การ์ดเวาเชอร์พร้อมลิงก์เรียบร้อยแล้ว ✓');
            return true;
          }
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return false;
      }
    }

    // 2. Fallback (Desktop / browsers without file-share): Open LINE share with OG rich preview card URL
    window.open(`https://line.me/R/msg/text/?${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    if (onToast) onToast('เปิดหน้าแชร์ LINE พร้อมแบนเนอร์การ์ดแล้วครับ (หรือกดบันทึกภาพเวาเชอร์ส่งแนบเพิ่มได้)');
    return true;
  }

  return { renderToCanvas, downloadCanvas, shareCardToLine };
})();
