// Sinh mã EAN-13 hợp lệ (có chữ số kiểm tra). 893 = mã quốc gia Việt Nam.
export function ean13(n, prefix = '893') {
  const body = (prefix + String(n).padStart(12 - prefix.length, '0')).slice(0, 12);
  const sum = [...body].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return body + ((10 - (sum % 10)) % 10);
}
