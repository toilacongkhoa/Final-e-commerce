import { useFavorites } from '../../store/favorites';

export default function FavoriteButton({ product, ...props }) {
  const { slugs, toggle } = useFavorites();
  const saved = slugs.includes(product.slug);
  const label = (saved ? 'Bỏ yêu thích ' : 'Yêu thích ') + product.name;
  return (
    <button type="button" className="gl-heart" aria-pressed={saved} title={label} aria-label={label}
      onClick={() => toggle(product.slug)} {...props}>
      <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21 3.8 13C-2.4 6.4 6.8-1 12 6c5.2-7 14.4.4 8.2 7Z" stroke="currentColor"
          strokeWidth="1.6" strokeLinejoin="round" fill={saved ? 'currentColor' : 'none'} />
      </svg>
    </button>
  );
}
