import { Link } from 'react-router-dom';
import Carousel from '../../../components/ui/Carousel';
import { categoryEditorialImage, SHOP_CATEGORIES } from '../../../lib/catalog';

const galleryCategories = ['kem-duong', 'son-moi', 'chong-nang', 'sua-rua-mat', 'kem-nen', 'serum', 'dac-tri-mun'];
const photos = galleryCategories.map((id) => ({ id, category: SHOP_CATEGORIES.find(({ slug }) => slug === id) }));

export default function SocialGallery() {
  return (
    <section className="store-wrap store-section" aria-label="Góc GlowLab">
      <Carousel className="store-gallery" items={photos} label="Ảnh"
        heading={<h2 className="store-heading">Góc GlowLab</h2>}
        renderItem={({ category }) => (
          <Link to={`/danh-muc/${category.slug}`} className="store-gallery-photo">
            <div className="store-zoom">
              <img loading="lazy" alt="" src={categoryEditorialImage(category.slug)} width="412" height="412" />
            </div>
            <span>{category.name} ↗</span>
          </Link>
        )}
      />
    </section>
  );
}
