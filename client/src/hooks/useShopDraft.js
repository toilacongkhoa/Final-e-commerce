import { useLayoutEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';

// Giữ trạng thái khi đi xem sản phẩm mà không ghi dữ liệu cá nhân vào trình duyệt.
export default function useShopDraft(name, initialValue) {
  const { drafts } = useOutletContext();
  const [value, setValue] = useState(() => drafts[name] ?? initialValue);
  useLayoutEffect(() => {
    drafts[name] = value;
  }, [drafts, name, value]);
  return [value, setValue];
}
