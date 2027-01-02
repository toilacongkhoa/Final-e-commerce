export const ZONE_QUESTION = {
  id: 'oilZone',
  text: 'Cuối ngày, dầu thường xuất hiện ở đâu rõ nhất?',
  multiple: false,
  options: [
    { id: 't-zone', text: 'Trán, mũi và cằm. Hai má ít bóng hoặc hơi căng.' },
    { id: 'all-over', text: 'Cả vùng chữ T lẫn hai má đều bóng dầu.' },
    { id: 'mostly-dry', text: 'Hầu như không bóng dầu, da vẫn khô hoặc căng.' },
    { id: 'unsure', text: 'Mình chưa để ý.' },
  ],
};

export function needsZoneQuestion({ q1, q4 }) {
  const oilSigns = ['b', 'c'];
  return (q1 === 'a' && oilSigns.includes(q4)) || (q4 === 'a' && oilSigns.includes(q1));
}
