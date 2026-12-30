const points = {
  fine: [[17,35],[20,37],[44,37],[47,35]],
  pores: [[14,34],[20,35],[17,39],[44,35],[50,34],[47,39],[28,19],[36,19],[32,16]],
  nose: [[28,19],[36,19],[32,16],[32,22],[29,35],[35,35]],
  chin: [[29,48],[35,50],[32,20]],
  acne: [[17,36],[20,41],[45,37],[49,34],[28,17],[36,19],[30,49]],
  spots: [[15,33],[19,37],[23,34],[45,37],[48,33],[42,35]],
};

function Spark({ x, y, scale = 1 }) {
  return <path transform={`translate(${x} ${y}) scale(${scale})`} d="M0-6Q.6-.6 5 0Q.6.6 0 6Q-.6.6-5 0Q-.6-.6 0-6Z" fill="#fffaf0" />;
}

function Marks({ kind }) {
  const strong = kind === 'flushed';
  if (points[kind]) {
    const blemish = kind === 'acne' || kind === 'chin';
    return points[kind].map(([x, y]) => <circle key={x + '-' + y} cx={x} cy={y}
      r={kind === 'fine' ? .7 : blemish ? 2.1 : 1.45} stroke="none"
      fill={blemish ? '#c16350' : '#9d7054'} />);
  }
  switch (kind) {
    case 'dry': return <path stroke="#a46745" d="m14 32 3 3-2 3 4 4m-2-7 4-1m25-1-1 4 3 2-2 4m-1-6-4 2M30 16l3 3-2 3" />;
    case 'oily': return <><Spark x={32} y={18} /><Spark x={16} y={36} scale={.8} /><Spark x={47} y={36} scale={.8} /></>;
    case 'zone': return <path stroke="none" fill="#c99750" opacity=".53" d="M16 17Q32 10 48 17L46 23H36L35 39H29L28 23H18Z M28 48h8v4h-8z" />;
    case 'pink':
    case 'flushed': return [18,46].map(x => <ellipse key={x} cx={x} cy="36" rx={strong ? 7 : 5} ry={strong ? 5 : 3} fill="#d66851" opacity={strong ? .65 : .38} stroke="none" />);
    case 'lines': return <path stroke="#a67b5e" d="M24 17q8-2 16 0m-16 4q8-2 16 0M13 29l-3-1m4 3-3 1m40-3 3-1m-4 3 3 1M25 39l-3 5m17-5 3 5" />;
    case 'dull': return <path fill="#8b8170" stroke="none" opacity=".5" d="M12 31q7 2 14 0-8 10-14 0m26 0q7 2 14 0-8 10-14 0" />;
    default: return <><Spark x={52} y={13} /><Spark x={57} y={23} scale={.56} /></>;
  }
}

export default function SkinIllustration({ kind }) {
  return (
    <svg className="quiz-art" viewBox="0 0 64 64" aria-hidden="true" stroke="currentColor"
      strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" fill="none">
      {kind === 'sun' || kind === 'cloud' ? <>
        <circle cx="32" cy="30" r="13" fill="#f5cf83" />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d="M32 7v5" transform={`rotate(${45 * i} 32 30)`} />)}
        {kind === 'cloud' && <path d="M20 51a8 8 0 0 1-2-16 12 12 0 0 1 23-1 9 9 0 1 1 4 17Z" fill="#faf8f2" />}
      </> : <>
        <path fill={kind === 'dull' ? '#d3beaa' : '#f7dfc8'} d="M10 26C10 11 19 5 32 5s22 6 22 21c0 11-4 20-14 28q-8 7-16 0C14 46 10 37 10 26Z" />
        <path d="M14 25q5-3 11 0m14 0q6-3 11 0M15 29q4 4 9 0m16 0q5 4 9 0M32 30l-1 7 3 1m-7 5q5 4 10 0" />
        <Marks kind={kind} />
      </>}
    </svg>
  );
}
