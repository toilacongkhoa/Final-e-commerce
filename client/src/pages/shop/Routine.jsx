import { useRef } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { vnd } from '../../lib/format';
import { productImage } from '../../lib/catalog';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Seo from '../../components/Seo';
import SkinProfile from './quiz/SkinProfile';
import { twoDigits } from './quiz/quizDetails';
import { getRoutine, priceOf, reasonFor, visibleSteps } from './quiz/routine';
import './quiz/Routine.css';

function Alternatives({ step, result, choose }) {
  const dialog = useRef(null);
  return (
    <>
      <button className="store-text-link" aria-haspopup="dialog" aria-label={'Đổi sản phẩm ' + step.name}
        onClick={() => dialog.current.showModal()}>Đổi món</button>
      <Modal dialogRef={dialog} className="gl-modal quiz-swap" aria-labelledby={'swap-' + step.slug}>
        <div>
          <div className="gl-row">
            <h3 id={'swap-' + step.slug}>{step.name}</h3>
            <button className="store-circle" aria-label="Đóng" onClick={() => dialog.current.close()}>×</button>
          </div>
          <p>Chọn một sản phẩm thay thế cho bước này.</p>
          {step.items.map((item) => (
            <button key={item.id} aria-pressed={step.product.id === item.id}
              onClick={() => { choose(item.id); dialog.current.close(); }}>
              <img src={productImage(item).url} alt="" />
              <span><small>{item.brand.name}</small>{item.name}<small>{reasonFor(item, result)}</small></span>
              <span>{vnd(priceOf(item))}{step.product.id === item.id && <small>✓ Đang chọn</small>}</span>
            </button>
          ))}
        </div>
      </Modal>
    </>
  );
}

function RoutineItem({ step, index, result, choose, toggle }) {
  const { product, included } = step;
  return (
    <li className="quiz-item">
      <div className="gl-row">
        <h3><span>{twoDigits(index + 1)}</span> {step.name}</h3>
        {step.items.length > 1 && <Alternatives step={step} result={result} choose={choose} />}
      </div>
      {!product ? <p className="gl-note">Chưa có sản phẩm khớp với lựa chọn của bạn cho bước này.</p> :
        <div className="quiz-product">
          <Link to={'/san-pham/' + product.slug}>
            <img src={productImage(product).url} alt="" />
            <span><small>{product.brand.name}</small>{product.name}<small>{reasonFor(product, result)}</small></span>
            <strong>{vnd(priceOf(product))}</strong>
          </Link>
          <label>
            <input type="checkbox" checked={included} onChange={toggle} aria-label={'Chọn mua ' + product.name} />
          </label>
        </div>}
    </li>
  );
}

export default function Routine({ result, questions, answers, choices, setChoices, reset, edit }) {
  const { addExtras } = useOutletContext();
  const { day = true, simple = false, selected = {}, excluded = [] } = choices;
  const routine = useQuery({
    queryKey: ['routine', result.id],
    queryFn: () => getRoutine(result),
  });
  const steps = visibleSteps(routine.data ?? [], choices);
  const products = steps.filter((step) => step.included && step.product).map((step) => step.product);
  const total = products.reduce((sum, product) => sum + priceOf(product), 0);
  const update = (changes) => setChoices({ ...choices, ...changes });

  return (
    <div className="quiz-result">
      <Seo title="Kết quả Skin Quiz" />
      <SkinProfile {...{ result, questions, answers, edit, reset }} />
      <section className="quiz-routine">
        <div className="gl-row">
          <h2 className="store-heading">Routine của bạn</h2>
          <select aria-label="Số bước chăm sóc" value={simple ? 'simple' : 'full'}
            onChange={(event) => update({ simple: event.target.value === 'simple' })}>
            <option value="full">Đầy đủ</option>
            <option value="simple">Tối giản</option>
          </select>
        </div>
        <div className="quiz-switch" role="group" aria-label="Thời điểm chăm sóc">
          <button aria-pressed={day} onClick={() => update({ day: true })}><span aria-hidden="true">☼</span> Buổi sáng</button>
          <button aria-pressed={!day} onClick={() => update({ day: false })}><span aria-hidden="true">☾</span> Buổi tối</button>
        </div>
        <p className="gl-note">{day
          ? answers.q7 === 'a' ? 'Bạn đã dùng kem chống nắng hằng ngày. Bỏ chọn món này nếu bạn vẫn còn ở nhà.'
            : 'Bạn chưa dùng kem chống nắng mỗi ngày. GlowLab gợi ý thêm bước này vào cuối buổi sáng.'
          : 'Buổi tối bỏ qua bước chống nắng. Đổi món ở bước dùng chung sẽ cập nhật cả hai buổi.'}</p>
        {routine.isPending && <p role="status">Đang tìm sản phẩm theo câu trả lời của bạn…</p>}
        {routine.isError && <p role="alert">Chưa tải được gợi ý. <button className="store-text-link" onClick={() => routine.refetch()}>Thử lại</button></p>}
        {steps.length > 0 && <>
          <ol key={String(day) + simple} className="quiz-list">
            {steps.map((step, index) => (
              <RoutineItem key={step.slug} {...{ step, index, result }}
                choose={(id) => update({ selected: { ...selected, [step.slug]: id }, excluded: excluded.filter((slug) => slug !== step.slug) })}
                toggle={() => update({ excluded: step.included ? [...excluded, step.slug] : excluded.filter((slug) => slug !== step.slug) })} />
            ))}
          </ol>
          <div className="quiz-buy">
            <div className="gl-row" role="status"><span>Đã chọn {products.length} sản phẩm</span><strong>{vnd(total)}</strong></div>
            <Button primary disabled={!products.length} onClick={() => addExtras(products, 'quiz')}>
              {products.length ? 'Thêm vào giỏ' : 'Chưa chọn sản phẩm'}
            </Button>
          </div>
        </>}
      </section>
    </div>
  );
}
