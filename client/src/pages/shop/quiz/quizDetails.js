export const details = {
  q1: {
    topic: 'Sau khi rửa mặt',
    hint: 'Nhớ lại lần bạn chưa thoa sản phẩm nào sau khi rửa mặt.',
  },
  q2: {
    topic: 'Lỗ chân lông',
    hint: 'Quan sát hai má, trán và mũi dưới ánh sáng tự nhiên.',
  },
  q3: {
    topic: 'Phản ứng với mỹ phẩm',
    hint: 'Hãy nghĩ đến vài lần gần nhất bạn thử một sản phẩm mới.',
  },
  q4: {
    topic: 'Vào cuối ngày',
  },
  oilZone: {
    topic: 'Làm rõ vùng da bóng dầu',
    hint: 'Bạn ghi nhận cả dấu hiệu khô và bóng dầu. Chọn tình trạng bạn gặp thường xuyên nhất.',
  },
  q5: {
    topic: 'Khi chuyển mùa',
    hint: 'Nhớ lại lúc trời chuyển lạnh, nóng lên hoặc độ ẩm thay đổi.',
  },
  q6: {
    topic: 'Tình trạng mụn',
    hint: 'Nghĩ về vài tuần gần đây, kể cả những ngày da bạn ít mụn.',
  },
  q7: {
    topic: 'Thói quen buổi sáng',
    hint: 'Chọn theo thói quen hiện tại, kể cả những ngày bạn ở nhà.',
  },
  concerns: {
    topic: 'Mục tiêu chăm sóc',
    hint: 'Chọn một hoặc nhiều mục. Bạn cũng có thể bỏ qua câu này.',
  },
};

export function responseText(question, answers) {
  const value = answers[question.id];
  return question.options.filter(({ id }) => question.multiple ? value.includes(id) : value === id)
    .map(({ text }) => text).join(' · ') || 'Không chọn';
}

export const twoDigits = (number) => String(number).padStart(2, '0');
