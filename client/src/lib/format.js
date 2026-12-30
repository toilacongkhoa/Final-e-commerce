export const vnd = (n) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(n ?? 0);

export const SKIN_LABEL = { DRY: 'Da khô', OILY: 'Da dầu', COMBINATION: 'Da hỗn hợp', SENSITIVE: 'Da nhạy cảm', NORMAL: 'Da thường' };
export const CONCERN_LABEL = { acne: 'Mụn', dark_spot: 'Thâm, nám', aging: 'Lão hóa', pores: 'Lỗ chân lông', dullness: 'Xỉn màu', dehydration: 'Thiếu nước' };

export const normalize = (value) => String(value).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
