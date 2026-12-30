import { Link } from 'react-router-dom';
import { SKIN_LABEL, CONCERN_LABEL } from '../../../lib/format';
import { responseText, details } from './quizDetails';

function ScoreExplanation({ result }) {
  const { score, skinType } = result;
  if (!score) return null;
  const highest = Math.max(...Object.values(score), 1);
  const balanced = skinType === 'COMBINATION' && score.DRY > 0 && score.OILY > 0 && Math.abs(score.DRY - score.OILY) < 2;
  return (
    <details className="quiz-scores">
      <summary>Vì sao có kết quả này?</summary>
      <p>Mỗi câu trả lời cộng điểm cho các nhóm da tương ứng. Điểm dưới đây chỉ dùng để so sánh trong bài quiz này.</p>
      {Object.entries(SKIN_LABEL).map(([key, label]) => (
        <div key={key} className="quiz-score" data-match={key === skinType}>
          <span>{label}</span>
          <span aria-hidden="true"><i style={{ width: score[key] / highest * 100 + '%' }} /></span>
          <span>{score[key]} điểm</span>
        </div>
      ))}
      <p>{balanced ? 'Điểm da dầu và da khô chênh nhau dưới 2 điểm nên kết quả nghiêng về da hỗn hợp.' :
        'Quiz chọn nhóm da cơ bản có điểm cao nhất.'} Từ 3 điểm nhạy cảm, bộ lọc thành phần sẽ được bật.
        {skinType === 'SENSITIVE' && ' Điểm nhạy cảm bằng hoặc cao hơn nhóm da cơ bản nên được chọn làm kết quả chính.'}</p>
    </details>
  );
}

export default function SkinProfile({ questions, answers, result, edit, reset }) {
  const { skinType, sensitive, concerns } = result;
  return (
    <section className="quiz-profile">
      <div className="quiz-cover">
        <img src="/storefront/skin-quiz.webp" alt="" />
        <div>
          <p className="gl-label">Kết quả Skin Quiz</p>
          <h1 className="store-heading" tabIndex={-1}>{SKIN_LABEL[skinType]}</h1>
        </div>
      </div>
      <div className="quiz-summary">
        {(concerns.length > 0 || sensitive) && <div className="quiz-tags">
          {sensitive && <span>Dễ kích ứng</span>}
          {concerns.map((key) => <span key={key}>{CONCERN_LABEL[key]}</span>)}
        </div>}
        <dl>
          {questions.filter((q) => ['q1', 'q4'].includes(q.id)).map((q) => (
            <div key={q.id}><dt>{details[q.id].topic}</dt><dd>{responseText(q, answers)}</dd></div>
          ))}
        </dl>
        {sensitive && <p>GlowLab đã lọc bỏ các món có thành phần được đánh dấu dễ gây kích ứng trong danh mục.</p>}
        <ScoreExplanation result={result} />
        <div className="gl-row">
          <button className="store-text-link" onClick={edit}>Sửa câu trả lời</button>
          <button className="store-text-link" onClick={reset}>Làm lại từ đầu</button>
        </div>
        <Link className="store-text-link" to={'/san-pham?skin=' + skinType}>Xem thêm sản phẩm cho {SKIN_LABEL[skinType].toLowerCase()} ↗</Link>
        <p className="gl-note">Gợi ý dựa trên câu trả lời của bạn và thông tin sản phẩm trong cửa hàng, chỉ mang tính tham khảo.</p>
      </div>
    </section>
  );
}
