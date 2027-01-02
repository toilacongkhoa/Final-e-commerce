import { failureReason } from './trace.js';
import { z } from 'zod';
import { categories, needs, skins, generateJson, getModel } from '../../services/gemini.js';

const price = z.number().int().min(1).max(1_000_000_000).nullable();
export const criteriaSchema = z.object({
  budgetKnown: z.boolean(), targetPriceVnd: price, minPriceVnd: price, maxPriceVnd: price,
  primaryNeed: z.enum(['unknown', ...needs]), secondaryNeeds: z.array(z.enum(needs)).max(3),
  skinType: z.enum(skins).nullable(), preferences: z.array(z.string().trim().min(1).max(120)).max(6),
}).strict();
export const emptyCriteria = {
  budgetKnown: false, targetPriceVnd: null, minPriceVnd: null, maxPriceVnd: null,
  primaryNeed: 'unknown', secondaryNeeds: [], skinType: null, preferences: [],
};
const analysis = z.object({
  action: z.enum(['search', 'clarify', 'out_of_scope']), reply: z.string().trim().max(1200), criteria: criteriaSchema,
}).strict();

const normalize = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const skinNames = { DRY: 'da kho', OILY: 'da dau', SENSITIVE: 'nhay cam', NORMAL: 'da thuong', COMBINATION: 'hon hop' };
const concerns = { acne: 'mun', dark_spot: 'tham', aging: 'lao hoa', pores: 'lo chan long', dullness: 'xin', dehydration: 'thieu nuoc' };

export const cheaper = question => /\b(re hon|mem hon|thap hon|cheaper)\b/.test(normalize(question));
const changesBudget = question => /\d|khong gioi han|gia nao|bo (can|gioi han|ngan sach)|khong (can|quan tam|gioi han).*gia|thoai mai|unlimited|no budget/i.test(normalize(question));

// Nếu Gemini gián đoạn, chỉ dùng các từ khóa và mức giá có thể nhận diện rõ.
function localAnalysis(question, previous) {
  const text = normalize(question);
  const skin = Object.keys(skinNames).find(k => text.includes(skinNames[k]));
  const issues = Object.keys(concerns).filter(k => text.includes(concerns[k]));
  const category = categories.find(k => text.includes(k.replaceAll('-', ' '))) ??
    (/\bkcn\b/.test(text) ? 'chong-nang' : /\bsrm\b/.test(text) ? 'sua-rua-mat' : /\bson\b/.test(text) ? 'son-moi' : null);
  const criteria = { ...previous, skinType: skin ?? previous.skinType };
  if (category) criteria.primaryNeed = category;
  if (issues.length) criteria.secondaryNeeds = issues.slice(0, 3);
  if (criteria.primaryNeed === 'unknown' && (skin || issues.length || /routine|cham soc/.test(text))) {
    criteria.primaryNeed = issues[0] ?? 'general';
  }
  const clarify = reply => ({ action: 'clarify', reply, criteria });
  const amount = text.match(/(?:^|\s)(?:(duoi|toi da|tam|khoang|tren|tu)\s*)?(\d+)\s*(k|nghin|ngan|tr|trieu|cu|vnd|d)?$/);
  if (/\d/.test(text)) {
    if (!amount || (text.match(/\d+/g) ?? []).length !== 1) return clarify('Bạn cho mình một mức giá cụ thể, ví dụ tối đa 500k nhé?');
    const [, kind, n, unit] = amount;
    const value = Number(n) * (!unit || ['vnd', 'd'].includes(unit) ? 1 : ['k', 'nghin', 'ngan'].includes(unit) ? 1000 : 1000000);
    if (value < 1000 || value > 1_000_000_000) return clarify('Bạn có thể ghi rõ số tiền bằng đồng hoặc nghìn đồng không?');
    if (kind === 'duoi' || kind === 'toi da') criteria.maxPriceVnd = value - Number(kind === 'duoi');
    else if (kind === 'tren' || kind === 'tu') criteria.minPriceVnd = value + Number(kind === 'tren');
    else criteria.targetPriceVnd = value;
    criteria.budgetKnown = true;
  } else if (/khong gioi han|gia nao cung duoc/.test(text)) {
    Object.assign(criteria, { budgetKnown: true, minPriceVnd: null, maxPriceVnd: null, targetPriceVnd: null });
  } else if (!skin && !issues.length && !category && !text.includes('routine') && !cheaper(text)) {
    return { action: 'out_of_scope', reply: 'Mình có thể giúp chọn và so sánh mỹ phẩm GlowLab theo nhu cầu và ngân sách.', criteria: previous };
  }
  return { action: 'search', criteria, reply: '' };
}

export async function analyze({ question, history = [], previousCriteria = emptyCriteria }, model = getModel('analysis'), trace) {
  let result;
  if (model) {
    trace?.step('model_start', { stage: 'analysis', source: model.provider ?? 'gemini' });
    try {
      result = analysis.parse(await generateJson(model, { question, history, previousCriteria }, trace?.traceId));
    } catch (error) {
      trace?.step('fallback', { stage: 'analysis', source: 'catalog', reason: failureReason(error) });
    }
  } else {
    trace?.step('fallback', { stage: 'analysis', source: 'catalog', reason: 'not_configured' });
  }
  const source = result ? (model.provider ?? 'gemini') : 'catalog';
  result ??= localAnalysis(question, previousCriteria);
  trace?.step('analysis_done', { source });
  const { action, criteria, reply } = result;
  const stop = (answer, state = criteria) => ({ source, answer, criteria: state, products: [] });
  if (action === 'out_of_scope') return stop(reply || 'Mình chỉ hỗ trợ tư vấn mỹ phẩm GlowLab.', previousCriteria);
  const comparePrice = cheaper(question) && !changesBudget(question) && previousCriteria.budgetKnown &&
    history.some(turn => turn.role === 'assistant' && turn.productIds?.length);
  if (comparePrice) Object.assign(criteria, previousCriteria);
  if (previousCriteria.budgetKnown && !changesBudget(question)) {
    for (const key of ['budgetKnown', 'minPriceVnd', 'maxPriceVnd', 'targetPriceVnd']) criteria[key] = previousCriteria[key];
  }
  const { minPriceVnd: min, maxPriceVnd: max, targetPriceVnd: target } = criteria;
  if (min && max && min > max) return stop('Khoảng giá chưa hợp lệ. Bạn muốn chọn từ bao nhiêu đến bao nhiêu?', previousCriteria);
  if (action === 'clarify' && reply && !comparePrice) return stop(reply);
  if (!criteria.budgetKnown && !min && !max && !target) return stop('Bạn muốn dành ngân sách bao nhiêu cho sản phẩm?');
  if (criteria.primaryNeed === 'unknown') return stop('Bạn đang tìm sản phẩm nào hoặc muốn cải thiện vấn đề da nào?');
  return { source, criteria, comparePrice };
}
