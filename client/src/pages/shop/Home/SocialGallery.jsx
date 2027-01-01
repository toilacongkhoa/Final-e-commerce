import { Link } from 'react-router-dom';
import Carousel from '../../../components/ui/Carousel';
import { SHOP_CATEGORIES } from '../../../lib/catalog';

const photos = ['mask', 'lip', 'sunscreen', 'toner', 'cleanser', 'makeup', 'serum', 'moisturizer'].map((id) => ({
  id,
  category: SHOP_CATEGORIES.find((category) => category.image === id && category.slug !== 'tay-trang'),
}));

export default function SocialGallery() {
  return (
    <section className="store-wrap store-section" aria-label="Góc GlowLab">
      <Carousel className="store-gallery" items={photos} label="Ảnh"
        heading={<h2 className="store-heading">Góc GlowLab</h2>}
        renderItem={({ id, category }) => (
          <Link to={`/danh-muc/${category.slug}`} className="store-gallery-photo">
            <div className="store-zoom">
              <img loading="lazy" alt="" src={`/storefront/edit-${id}.webp`} width="412" height="412" />
            </div>
            <span>{category.name} ↗</span>
          </Link>
        )}
      />
    </section>
  );
}
