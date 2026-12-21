// Dữ liệu danh mục nền. SV3 mở rộng lên 80 sản phẩm / 30 thành phần (xem generate.js).
export const BRANDS = [
  ['La Roche-Posay', 'Pháp'], ['CeraVe', 'Mỹ'], ['Cocoon', 'Việt Nam'], ['The Ordinary', 'Canada'],
  ['Klairs', 'Hàn Quốc'], ['Some By Mi', 'Hàn Quốc'], ['Bioderma', 'Pháp'], ['Paula\'s Choice', 'Mỹ'],
  ['Innisfree', 'Hàn Quốc'], ['Anessa', 'Nhật Bản'], ['Hada Labo', 'Nhật Bản'], ['Simple', 'Anh'],
  ['Avène', 'Pháp'], ['Skin1004', 'Hàn Quốc'], ['Torriden', 'Hàn Quốc'],
];

// [tên, slug, slug cha]
export const CATEGORIES = [
  ['Chăm sóc da mặt', 'cham-soc-da-mat', null],
  ['Trang điểm', 'trang-diem', null],
  ['Sữa rửa mặt', 'sua-rua-mat', 'cham-soc-da-mat'],
  ['Tẩy trang', 'tay-trang', 'cham-soc-da-mat'],
  ['Toner', 'toner', 'cham-soc-da-mat'],
  ['Serum', 'serum', 'cham-soc-da-mat'],
  ['Kem dưỡng', 'kem-duong', 'cham-soc-da-mat'],
  ['Chống nắng', 'chong-nang', 'cham-soc-da-mat'],
  ['Mặt nạ', 'mat-na', 'cham-soc-da-mat'],
  ['Đặc trị mụn', 'dac-tri-mun', 'cham-soc-da-mat'],
  ['Kem nền', 'kem-nen', 'trang-diem'],
  ['Son môi', 'son-moi', 'trang-diem'],
];

// [tên, chức năng, gây kích ứng cho da nhạy cảm?, mô tả]
export const INGREDIENTS = [
  ['Niacinamide', 'Làm sáng, kiểm soát dầu', false, 'Vitamin B3 giúp mờ thâm, se lỗ chân lông và củng cố hàng rào bảo vệ da.'],
  ['Salicylic Acid (BHA)', 'Trị mụn, làm sạch lỗ chân lông', true, 'Acid tan trong dầu, len vào lỗ chân lông để giảm mụn đầu đen.'],
  ['Hyaluronic Acid', 'Cấp ẩm', false, 'Giữ nước gấp nhiều lần trọng lượng, giúp da căng mọng.'],
  ['Ceramide', 'Phục hồi hàng rào da', false, 'Lipid tự nhiên của da, giúp giảm mất nước qua biểu bì.'],
  ['Retinol', 'Chống lão hóa', true, 'Dẫn xuất vitamin A, thúc đẩy tái tạo tế bào, giảm nếp nhăn.'],
  ['Vitamin C', 'Chống oxy hóa, làm sáng', true, 'Ascorbic acid giúp làm đều màu da và mờ thâm.'],
  ['Centella Asiatica', 'Làm dịu', false, 'Chiết xuất rau má giúp làm dịu và hỗ trợ phục hồi da.'],
  ['Zinc Oxide', 'Chống nắng vật lý', false, 'Màng lọc khoáng phản xạ tia UVA/UVB, phù hợp da nhạy cảm.'],
  ['Panthenol', 'Làm dịu, cấp ẩm', false, 'Provitamin B5 giảm kích ứng và giữ ẩm.'],
  ['Glycolic Acid (AHA)', 'Tẩy tế bào chết', true, 'Acid gốc nước giúp làm mịn và sáng bề mặt da.'],
];

// [tên, brand idx, category slug, giá, skinTypes, concerns, usageDays, các thành phần idx, mô tả]
export const PRODUCTS = [
  ['Sữa rửa mặt tạo bọt cho da dầu', 0, 'sua-rua-mat', 395000, ['OILY', 'COMBINATION'], ['acne', 'pores'], 60, [0, 1], 'Gel rửa mặt làm sạch sâu, giảm dầu thừa, không làm khô căng da.'],
  ['Sữa rửa mặt dịu nhẹ cho da khô', 1, 'sua-rua-mat', 345000, ['DRY', 'NORMAL', 'SENSITIVE'], ['dehydration'], 75, [2, 3], 'Sữa rửa mặt dạng kem chứa ceramide, làm sạch mà vẫn giữ ẩm.'],
  ['Nước tẩy trang micellar', 6, 'tay-trang', 420000, ['SENSITIVE', 'NORMAL', 'DRY'], ['dehydration'], 60, [8], 'Tẩy trang dịu nhẹ, không cần rửa lại, phù hợp da nhạy cảm.'],
  ['Toner cân bằng không cồn', 4, 'toner', 320000, ['SENSITIVE', 'DRY', 'NORMAL'], ['dehydration', 'dullness'], 90, [2, 8], 'Toner cấp ẩm, cân bằng pH sau khi rửa mặt.'],
  ['Toner BHA làm sạch lỗ chân lông', 7, 'toner', 750000, ['OILY', 'COMBINATION'], ['acne', 'pores'], 90, [1], 'Dung dịch BHA 2% giảm mụn đầu đen và se lỗ chân lông.'],
  ['Serum Niacinamide 10% + Zinc', 3, 'serum', 280000, ['OILY', 'COMBINATION', 'NORMAL'], ['acne', 'pores', 'dark_spot'], 60, [0], 'Serum kiểm soát dầu, mờ thâm mụn, se khít lỗ chân lông.'],
  ['Serum Vitamin C làm sáng da', 4, 'serum', 450000, ['NORMAL', 'COMBINATION', 'DRY'], ['dark_spot', 'dullness'], 60, [5], 'Serum vitamin C giúp da sáng đều màu, mờ thâm nám.'],
  ['Serum Retinol 0.3% chống lão hóa', 7, 'serum', 890000, ['NORMAL', 'DRY', 'COMBINATION'], ['aging'], 90, [4], 'Retinol nồng độ thấp cho người mới bắt đầu, giảm nếp nhăn.'],
  ['Serum rau má phục hồi', 13, 'serum', 390000, ['SENSITIVE', 'OILY', 'COMBINATION'], ['acne'], 60, [6, 8], 'Tinh chất rau má làm dịu da mụn và da kích ứng.'],
  ['Serum cấp ẩm Hyaluronic Acid 5D', 14, 'serum', 420000, ['DRY', 'NORMAL', 'SENSITIVE', 'COMBINATION', 'OILY'], ['dehydration'], 60, [2, 8], 'Năm loại HA kích thước khác nhau cấp ẩm nhiều tầng.'],
  ['Kem dưỡng phục hồi Ceramide', 1, 'kem-duong', 410000, ['DRY', 'SENSITIVE', 'NORMAL'], ['dehydration'], 75, [3, 2], 'Kem dưỡng giàu ceramide phục hồi hàng rào bảo vệ da.'],
  ['Gel dưỡng ẩm cho da dầu', 10, 'kem-duong', 260000, ['OILY', 'COMBINATION'], ['dehydration', 'pores'], 60, [2], 'Gel mỏng nhẹ, thấm nhanh, cấp ẩm không gây bít tắc.'],
  ['Kem chống nắng vật lý SPF50+', 12, 'chong-nang', 480000, ['SENSITIVE', 'DRY', 'NORMAL'], ['aging', 'dark_spot'], 45, [7], 'Chống nắng khoáng chất dịu nhẹ cho da nhạy cảm.'],
  ['Sữa chống nắng SPF50+ PA++++', 9, 'chong-nang', 535000, ['OILY', 'COMBINATION', 'NORMAL'], ['aging', 'dark_spot'], 45, [7], 'Kết cấu sữa mỏng nhẹ, chống trôi, kiềm dầu tốt.'],
  ['Chấm mụn BHA cấp tốc', 5, 'dac-tri-mun', 185000, ['OILY', 'COMBINATION'], ['acne'], 90, [1, 6], 'Gel chấm mụn giúp gom cồi, giảm sưng nhanh.'],
  ['Mặt nạ đất sét bí đao', 2, 'mat-na', 215000, ['OILY', 'COMBINATION'], ['acne', 'pores'], 45, [0], 'Mặt nạ đất sét làm sạch sâu, hút dầu thừa.'],
];
