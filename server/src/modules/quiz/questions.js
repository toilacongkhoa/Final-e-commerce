// Bộ câu hỏi Skin Quiz. Mỗi đáp án cộng điểm vào các thang loại da.
// Câu `concerns` chọn nhiều, không cộng điểm loại da.
export const QUESTIONS = [
  { id: 'q1', text: 'Khoảng 1 giờ sau khi rửa mặt (không bôi gì), da bạn thế nào?', options: [
    { id: 'a', text: 'Căng, khô, có thể bong tróc', score: { DRY: 3 } },
    { id: 'b', text: 'Bóng dầu khắp mặt', score: { OILY: 3 } },
    { id: 'c', text: 'Bóng ở vùng chữ T, hai má bình thường', score: { COMBINATION: 3 } },
    { id: 'd', text: 'Thoải mái, không khô không dầu', score: { NORMAL: 3 } },
  ] },
  { id: 'q2', text: 'Lỗ chân lông của bạn?', options: [
    { id: 'a', text: 'Nhỏ, gần như không thấy', score: { DRY: 2, NORMAL: 1 } },
    { id: 'b', text: 'To, thấy rõ trên toàn mặt', score: { OILY: 2 } },
    { id: 'c', text: 'To ở mũi và trán', score: { COMBINATION: 2 } },
  ] },
  { id: 'q3', text: 'Bạn có hay bị đỏ, rát, ngứa khi dùng sản phẩm mới?', options: [
    { id: 'a', text: 'Thường xuyên', score: { SENSITIVE: 3 } },
    { id: 'b', text: 'Thỉnh thoảng', score: { SENSITIVE: 1 } },
    { id: 'c', text: 'Hầu như không', score: {} },
  ] },
  { id: 'q4', text: 'Cuối ngày, lớp trang điểm/kem chống nắng của bạn?', options: [
    { id: 'a', text: 'Bị mốc, bám vào vùng da khô', score: { DRY: 2 } },
    { id: 'b', text: 'Trôi, bóng nhờn', score: { OILY: 2 } },
    { id: 'c', text: 'Trôi ở vùng chữ T', score: { COMBINATION: 2 } },
    { id: 'd', text: 'Vẫn ổn', score: { NORMAL: 2 } },
  ] },
  { id: 'q5', text: 'Da bạn phản ứng thế nào khi thời tiết thay đổi?', options: [
    { id: 'a', text: 'Khô ráp, nứt nẻ', score: { DRY: 2 } },
    { id: 'b', text: 'Đỏ, kích ứng', score: { SENSITIVE: 2 } },
    { id: 'c', text: 'Ít thay đổi', score: { NORMAL: 1, OILY: 1 } },
  ] },
  { id: 'q6', text: 'Tần suất nổi mụn của bạn?', options: [
    { id: 'a', text: 'Hầu như không', score: { NORMAL: 1, DRY: 1 } },
    { id: 'b', text: 'Thỉnh thoảng, quanh vùng chữ T', score: { COMBINATION: 2 } },
    { id: 'c', text: 'Thường xuyên, nhiều vùng', score: { OILY: 2 } },
  ] },
  { id: 'q7', text: 'Bạn đang dùng kem chống nắng mỗi ngày?', options: [
    { id: 'a', text: 'Có', score: {} },
    { id: 'b', text: 'Không', score: {} },
  ] },
  { id: 'concerns', multiple: true, text: 'Bạn muốn cải thiện vấn đề nào? (chọn nhiều)', options: [
    { id: 'acne', text: 'Mụn' },
    { id: 'dark_spot', text: 'Thâm, nám' },
    { id: 'aging', text: 'Lão hóa, nếp nhăn' },
    { id: 'pores', text: 'Lỗ chân lông to' },
    { id: 'dullness', text: 'Da xỉn màu' },
    { id: 'dehydration', text: 'Thiếu nước' },
  ] },
];

export const CONCERN_IDS = QUESTIONS.find((q) => q.id === 'concerns').options.map((o) => o.id);
