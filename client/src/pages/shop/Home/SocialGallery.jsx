import { Link } from 'react-router-dom';
import Carousel from '../../../components/ui/Carousel';
import { homeCategoryImages, SHOP_CATEGORIES } from '../../../lib/catalog';

const photos = Object.entries(homeCategoryImages).map(([id, image]) => ({
  id, image, category: SHOP_CATEGORIES.find(({ slug }) => slug === id),
}));

export default function SocialGallery() {
  return (
    <section className="store-wrap store-section" aria-label="Góc GlowLab">
      <Carousel className="store-gallery" items={photos} label="Ảnh"
        heading={<h2 className="store-heading">Góc GlowLab</h2>}
        renderItem={({ category, image }) => (
          <Link to={`/danh-muc/${category.slug}`} className="store-gallery-photo">
            <div className="store-zoom">
              <img loading="lazy" alt="" src={image} width="412" height="412" />
            </div>
            <span>{category.name} ↗</span>
          </Link>
        )}
      />
    </section>
  );
}
