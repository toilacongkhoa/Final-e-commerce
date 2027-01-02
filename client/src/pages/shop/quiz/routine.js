import { CONCERN_LABEL, SKIN_LABEL } from '../../../lib/format';

export const priceOf = (item) => Number(item.salePrice ?? item.price);

function matches(item, result) {
  return item.concerns.filter((value) => result.concerns.includes(value));
}

export function reasonFor(item, result) {
  return [SKIN_LABEL[result.skinType], ...matches(item, result).map((key) => CONCERN_LABEL[key])].join(' · ');
}

export function visibleSteps(data, { day = true, simple, selected = {}, excluded = [] }) {
  return data.filter((step) => (day || !step.dayOnly) && (!simple || !step.optional))
    .map((step) => ({
      ...step,
      product: step.items.find((item) => item.id === selected[step.slug]) ?? step.items[0],
      included: !excluded.includes(step.slug),
    }));
}
