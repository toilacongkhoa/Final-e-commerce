import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { createRequire } from 'node:module';
import { once } from 'node:events';

const resolve = createRequire(import.meta.url).resolve;
const regular = resolve('dejavu-fonts-ttf/ttf/DejaVuSans.ttf');
const bold = resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf');
const money = n => n.toLocaleString('vi-VN') + ' ₫';
const ink = '#383b33', muted = '#65695e', light = '#f1f2eb';

export async function renderInvoice(order, url) {
  const qr = await QRCode.toBuffer(url, { width: 420, margin: 4, errorCorrectionLevel: 'M' });
  const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Title: 'GlowLab • ' + order.code } });
  const chunks = [];
  doc.on('data', chunk => chunks.push(chunk));
  const done = once(doc, 'end');
  let page = 0, y;
  const text = (value, x, top, width, size = 10, font = regular, align = 'left', color = ink) => {
    doc.font(font).fontSize(size).fillColor(color).text(String(value), x, top, { width, align });
  };
  const rule = top => doc.moveTo(40, top).lineTo(555, top).strokeColor('#d8dacf').stroke();
  function header(table = true) {
    if (page++) doc.addPage();
    text('glowlab.', 40, 34, 220, 26, bold);
    text('HÓA ĐƠN BÁN HÀNG', 260, 36, 295, 14, bold, 'right');
    text(order.code, 260, 58, 295, 10, regular, 'right', muted);
    rule(81);
    text('Chứng từ mô phỏng của đồ án GlowLab • Không có giá trị thuế', 40, 795, 455, 8, regular, 'left', muted);
    text('Trang ' + page, 495, 795, 60, 8, regular, 'right', muted);
    y = 99;
    if (page === 1) {
      const date = order.paidAt.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
      text('Đã thanh toán   /   ' + (order.paymentMethod === 'COD' ? 'COD' : 'VNPay Sandbox') + '   /   ' + date, 40, y, 515, 10, bold);
      text('Người nhận   ' + order.receiverName, 40, y + 23, 515);
      y = doc.y + 22;
    }
    if (!table) return;
    doc.rect(40, y, 515, 32).fill(light);
    text('Sản phẩm', 50, y + 9, 225, 10, bold);
    text('SL', 275, y + 9, 45, 10, bold, 'right');
    text('Đơn giá', 320, y + 9, 105, 10, bold, 'right');
    text('Thành tiền', 425, y + 9, 120, 10, bold, 'right');
    y += 32;
  }
  header();
  for (const line of order.items) {
    const name = line.productName ?? line.product.name;
    const height = doc.font(regular).fontSize(10).heightOfString(name, { width: 218 }) + 22;
    if (y + height > 760) header();
    text(name, 50, y + 11, 218);
    text(line.qty, 270, y + 11, 50, 9, regular, 'right');
    text(money(line.unitPrice), 320, y + 11, 105, 10, regular, 'right');
    text(money(line.qty * line.unitPrice), 425, y + 11, 120, 10, regular, 'right');
    y += height;
    rule(y);
  }
  if (y + 202 > 770) header(false);
  y += 22;
  doc.image(qr, 40, y, { width: 118, link: url });
  text('Quét QR để xác thực', 40, y + 121, 120, 9, regular, 'center', muted);
  doc.link(40, y + 120, 120, 18, url);
  for (const [label, value] of [['Tạm tính', order.subtotal], ['Giảm giá', -order.discount], ['Vận chuyển', order.shippingFee]]) {
    text(label, 245, y, 155);
    text(money(value), 397, y, 148, 10, regular, 'right');
    y += 25;
  }
  doc.rect(235, y, 320, 40).fill(light);
  text('Tổng cộng', 245, y + 11, 128, 12, bold);
  text(money(order.total), 370, y + 11, 175, 12, bold, 'right');
  if (order.voucher) text('Mã ưu đãi   ' + order.voucher.code, 235, y + 50, 320, 9, regular, 'right', muted);
  doc.end();
  await done;
  return Buffer.concat(chunks);
}
