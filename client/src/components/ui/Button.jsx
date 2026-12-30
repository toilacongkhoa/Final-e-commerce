import { Link } from 'react-router-dom';

function setFillOrigin(event) {
  const button = event.currentTarget;
  const rect = button.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  const horizontal = Math.abs(x) > Math.abs(y);
  button.style.setProperty('--fill-origin', horizontal ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'top' : 'bottom'));
  button.style.setProperty('--fill-scale', horizontal ? 'scaleX(0)' : 'scaleY(0)');
}

export default function Button({ to, primary = false, className = '', ...props }) {
  const classes = ['store-button', primary && 'store-button-primary', className].filter(Boolean).join(' ');
  const shared = { className: classes, onPointerEnter: setFillOrigin, ...props };
  if (to) return <Link to={to} {...shared} />;
  return <button type="button" {...shared} />;
}
