// Lập lịch nền. Bật/tắt từng job khi module tương ứng sẵn sàng.
import cron from 'node-cron';

export function startJobs(log) {
  // TODO(SV3, tuần 2): ETL ghi lại các bảng tổng hợp (agg_*) cho Dashboard, mỗi 15 phút
  cron.schedule('*/15 * * * *', () => log.debug('etl: chưa làm'));
  // Chưa triển khai (docs/final/THIET_KE_HE_THONG.md mục 6.4), cần dịch vụ email + mailer.js trước:
  //   email nhắc giỏ hàng bỏ quên, mỗi 30 phút; email nhắc mua lại, 9h sáng mỗi ngày (Asia/Ho_Chi_Minh)
}
