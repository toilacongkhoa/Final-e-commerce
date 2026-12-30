import Button from '../../../components/ui/Button';

export default function QuizBanner() {
  return (
    <section className="store-wrap store-quiz-section" aria-labelledby="store-quiz-title">
      <div className="overflow-clip">
        <div className="store-zoom h-full"><img src="/storefront/routine.webp" alt="Bộ chăm sóc da GlowLab trên nền đá sáng" width="1200" height="800" loading="lazy" /></div>
      </div>
      <div className="store-quiz-copy">
        <h2 id="store-quiz-title" className="store-heading">Routine của riêng bạn.</h2>
        <p>Trả lời vài câu hỏi về làn da để tìm sản phẩm phù hợp với nhu cầu chăm sóc hằng ngày.</p>
        <Button to="/skin-quiz" primary>Bắt đầu Skin Quiz <span aria-hidden="true">↗</span></Button>
      </div>
    </section>
  );
}
