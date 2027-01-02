// Các module chưa làm. Khi bắt đầu một module, tạo thư mục riêng trong modules/ và gỡ dòng tương ứng ở đây.
import { Router } from 'express';
import { notImplemented } from '../../lib/httpError.js';

export const ingredientsRouter = Router().get('/:slug', notImplemented('SV1', 'trang thành phần (tuần 3)'));
