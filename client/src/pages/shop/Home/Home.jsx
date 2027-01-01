import { Link, useSearchParams } from 'react-router-dom';
import { campaigns } from '../../../lib/demoOrders';
import SocialGallery from './SocialGallery';
import Seo from '../../../components/Seo';
import FeaturedProducts from './FeaturedProducts';
import HeroBanner from './HeroBanner';
import QuizBanner from './QuizBanner';
import SkinTypes from './SkinTypes';
import './Home.css';

export default function Home() {
  const [params] = useSearchParams();
  const campaign = campaigns.find(([slug]) => slug === params.get('utm_campaign'));
  return (
    <>
      <Seo description="Khám phá mỹ phẩm và tìm routine chăm sóc phù hợp với làn da của bạn qua Skin Quiz của GlowLab." />
      <HeroBanner />
      {campaign && (
        <Link className="store-wrap collection-announcement block mt-6" to="/san-pham">
          {campaign[1]} × GlowLab · Dùng mã {campaign[2]} giảm 10% cho đơn từ 300.000 ₫, tối đa 100.000 ₫ ↗
        </Link>
      )}
      <FeaturedProducts />
      <QuizBanner />
      <SocialGallery />
      <SkinTypes />
    </>
  );
}
