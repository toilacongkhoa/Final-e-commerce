// Keep the answer IDs and scoring on the server. These cues help with the visual choices.
export const details = {
  q1: {
    topic: 'Sau khi rửa mặt', photo: 'edit-cleanser',
    hint: 'Nhớ lại lần bạn chưa thoa sản phẩm nào sau khi rửa mặt.',
    art: { a: 'dry', b: 'oily', c: 'zone', d: 'calm' },
  },
  q2: {
    topic: 'Lỗ chân lông', photo: 'edit-glow',
    hint: 'Quan sát hai má, trán và mũi dưới ánh sáng tự nhiên.',
    art: { a: 'fine', b: 'pores', c: 'nose' },
  },
  q3: {
    topic: 'Phản ứng với mỹ phẩm', photo: 'edit-serum',
    hint: 'Hãy nghĩ đến vài lần gần nhất bạn thử một sản phẩm mới.',
    art: { a: 'flushed', b: 'pink', c: 'calm' },
  },
  q4: {
    topic: 'Vào cuối ngày', photo: 'edit-makeup',
    hint: 'Vùng chữ T gồm trán, mũi và cằm. Chọn tình trạng thường gặp nhất.',
    art: { a: 'dry', b: 'oily', c: 'zone', d: 'calm' },
  },
  q5: {
    topic: 'Khi chuyển mùa', photo: 'edit-moisturizer',
    hint: 'Nhớ lại lúc trời chuyển lạnh, nóng lên hoặc độ ẩm thay đổi.',
    art: { a: 'dry', b: 'flushed', c: 'calm' },
  },
  q6: {
    topic: 'Tình trạng mụn', photo: 'edit-mask',
    hint: 'Nghĩ về vài tuần gần đây, kể cả những ngày da bạn ít mụn.',
    art: { a: 'calm', b: 'chin', c: 'acne' },
  },
  q7: {
    topic: 'Thói quen buổi sáng', photo: 'edit-sunscreen',
    hint: 'Chọn theo thói quen hiện tại, kể cả những ngày bạn ở nhà.',
    art: { a: 'sun', b: 'cloud' },
  },
  concerns: {
    topic: 'Mục tiêu chăm sóc', photo: 'skin-quiz',
    hint: 'Chọn một hoặc nhiều mục. Bạn cũng có thể bỏ qua câu này.',
    art: { acne: 'acne', dark_spot: 'spots', aging: 'lines', pores: 'pores', dullness: 'dull', dehydration: 'dry' },
  },
};

export function responseText(question, answers) {
  const value = answers[question.id];
  return question.options.filter(({ id }) => question.multiple ? value.includes(id) : value === id)
    .map(({ text }) => text).join(' · ') || 'Không chọn';
}

export const twoDigits = (number) => String(number).padStart(2, '0');
