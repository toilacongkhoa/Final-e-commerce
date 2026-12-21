// Chủ sở hữu: SV1 (tuần 3). Luồng: docs/THIET_KE_HE_THONG.md mục 6.2.
import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';

export const geminiEnabled = Boolean(env.GEMINI_API_KEY);

export const SYSTEM_PROMPT = `Bạn là chuyên viên tư vấn chăm sóc da của cửa hàng GlowLab.
Chỉ tư vấn về chăm sóc da và chỉ gợi ý sản phẩm có trong danh sách PRODUCTS được cung cấp.
Không chẩn đoán hay điều trị bệnh; nếu có dấu hiệu bệnh lý, khuyên người dùng gặp bác sĩ da liễu.
Trả lời ngắn gọn bằng tiếng Việt, định dạng JSON: {"answer": string, "product_ids": number[]}.`;

export function getModel() {
  if (!geminiEnabled) return null;
  return new GoogleGenerativeAI(env.GEMINI_API_KEY).getGenerativeModel({
    model: env.GEMINI_MODEL,
    systemInstruction: SYSTEM_PROMPT,
    generationConfig: { responseMimeType: 'application/json', temperature: 0.4, maxOutputTokens: 600 },
  });
}
