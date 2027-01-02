import Seo from '../../components/Seo';
import AdviceChat from '../../components/chat/AdviceChat';

export default function Advice() {
  return (
    <section className="gl-split gl-advice">
      <Seo title="Tư vấn sản phẩm" />
      <div className="gl-visual"><img src="/storefront/edit-glow.webp" alt="" /></div>
      <div className="gl-pane"><AdviceChat /></div>
    </section>
  );
}
