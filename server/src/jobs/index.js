// Lập lịch nền. Bật/tắt từng job khi module tương ứng sẵn sàng.
import { expirePayments } from '../modules/payments/settle.js';
import cron from 'node-cron';
import { refreshAnalytics } from './etl.js';

export function startJobs(log) {
  cron.schedule('*/15 * * * *', async () => {
    try {
      log.info('ETL Dashboard', await refreshAnalytics());
    } catch (error) {
      console.error('ETL Dashboard thất bại', error);
    }
  }, { timezone: 'Asia/Ho_Chi_Minh', noOverlap: true });
  cron.schedule('*/5 * * * *', async () => {
    try { await expirePayments(); }
    catch (error) { console.error('Không dọn được giao dịch VNPay hết hạn', error); }
  }, { noOverlap: true });
  // Chưa triển khai (docs/final/THIET_KE_HE_THONG.md mục 6.4), cần dịch vụ email + mailer.js trước:
  //   email nhắc giỏ hàng bỏ quên, mỗi 30 phút; email nhắc mua lại, 9h sáng mỗi ngày (Asia/Ho_Chi_Minh)
}
