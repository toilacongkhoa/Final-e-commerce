import { useRef } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { vnd } from '../../lib/format';
import { productImage } from '../../lib/catalog';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Seo from '../../components/Seo';
import SkinProfile from './quiz/SkinProfile';
import { twoDigits } from './quiz/quizDetails';
import { budgetPlan, priceOf, reasonFor, visibleSteps } from './quiz/routine';
import './quiz/Routine.css';

function Alternatives({ step, result, choose, allowance }) {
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
            <button key={item.id} aria-pressed={step.product.id === item.id} disabled={priceOf(item) > allowance}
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

function RoutineItem({ step, index, result, choose, toggle, allowance }) {
  const { product, included } = step;
  return (
    <li className="quiz-item">
      <div className="gl-row">
        <h3><span>{twoDigits(index + 1)}</span> {step.name}</h3>
        {step.items.length > 1 && <Alternatives {...{ step, result, choose, allowance }} />}
      </div>
      {!product ? <p className="gl-note">Chưa có sản phẩm khớp với lựa chọn của bạn cho bước này.</p> :
        <div className="quiz-product">
          <Link to={'/san-pham/' + product.slug}>
            <img src={productImage(product).url} alt="" />
            <span><small>{product.brand.name}</small>{product.name}<small>{reasonFor(product, result)}</small></span>
            <strong>{vnd(priceOf(product))}</strong>
          </Link>
          <label>
            <input type="checkbox" checked={included} disabled={!included && priceOf(product) > allowance}
              onChange={toggle} aria-label={'Chọn mua ' + product.name} />
          </label>
        </div>}
    </li>
  );
}

function RoutineBudget({ budget, minimum, apply }) {
  return (
    <div className="quiz-budget">
      <form onSubmit={(event) => {
        event.preventDefault();
        apply(Number(new FormData(event.currentTarget).get('budget')));
      }}>
        <label>
          <span>Ngân sách mỗi buổi</span>
          <span className="quiz-budget-field">
            <input key={budget} name="budget" type="number" inputMode="numeric" min="1" max="1000000000" step="1"
              required placeholder="Ví dụ 500000" defaultValue={budget ?? ''} />
            <span aria-hidden="true">₫</span>
          </span>
        </label>
        <Button type="submit">Áp dụng</Button>
        {budget != null && <button type="button" className="store-text-link" onClick={() => apply(null)}>Bỏ giới hạn</button>}
      </form>
      {budget != null && budget < minimum && (
        <p className="gl-note">Các bước cơ bản có sẵn cần ít nhất {vnd(minimum)}. Gợi ý chỉ chọn các món vừa ngân sách.</p>
      )}
    </div>
  );
}

export default function Routine({ result, questions, answers, choices, setChoices, reset, edit }) {
  const { addExtras } = useOutletContext();
  const { day = true, simple = false, selected = {}, excluded = [], budget, budgetEdits = {} } = choices;
  const view = `${day ? 'day' : 'night'}-${simple ? 'simple' : 'full'}`;
  const plan = budget == null ? null : budgetPlan(visibleSteps(result.routine, { day, simple }), budget);
  const edited = budgetEdits[view];
  const steps = plan?.steps.map((step) => {
    const choice = edited?.[step.slug];
    if (!choice) return step;
    return { ...step, product: step.items.find(item => item.id === choice.id) ?? step.product, included: choice.included };
  }) ?? visibleSteps(result.routine, choices);
  const products = steps.filter((step) => step.included && step.product).map((step) => step.product);
  const total = products.reduce((sum, product) => sum + priceOf(product), 0);
  const overBudget = budget != null && total > budget;
  const update = (changes) => setChoices({ ...choices, ...changes });

  function changeProduct(step, id, included) {
    if (budget == null) {
      update({
        selected: { ...selected, [step.slug]: id },
        excluded: included ? excluded.filter(slug => slug !== step.slug) : [...excluded, step.slug],
      });
      return;
    }
    const product = step.items.find(item => item.id === id);
    const previous = step.included ? priceOf(step.product) : 0;
    if (included && (!product || total - previous + priceOf(product) > budget)) return;
    update({ budgetEdits: { ...budgetEdits, [view]: { ...edited, [step.slug]: { id, included } } } });
  }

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
          ? answers.q7 === 'a' ? 'Bạn đã dùng kem chống nắng hằng ngày. Bỏ chọn nếu bạn đã có sản phẩm phù hợp.'
            : 'Bạn chưa dùng kem chống nắng mỗi ngày. GlowLab gợi ý thêm bước này vào cuối buổi sáng.'
          : 'Buổi tối bỏ qua bước chống nắng.'}</p>
        <RoutineBudget budget={budget} minimum={plan?.minimum} apply={(amount) => {
          if (amount !== budget) update({ budget: amount, budgetEdits: {} });
        }} />
        {steps.length > 0 && <>
          <ol key={String(day) + simple} className="quiz-list">
            {steps.map((step, index) => (
              <RoutineItem key={step.slug} {...{ step, index, result }}
                allowance={budget == null ? Infinity : budget - total + (step.product && step.included ? priceOf(step.product) : 0)}
                choose={(id) => changeProduct(step, id, true)}
                toggle={() => changeProduct(step, step.product.id, !step.included)} />
            ))}
          </ol>
          <div className="quiz-buy">
            <div className="gl-row" role="status">
              <span>Đã chọn {products.length} sản phẩm{budget != null && <small>Ngân sách {vnd(budget)}</small>}</span>
              <strong>{vnd(total)}</strong>
            </div>
            <Button primary disabled={!products.length || overBudget} onClick={() => addExtras(products, 'quiz')}>
              {overBudget ? 'Vượt ngân sách' : products.length ? 'Thêm vào giỏ' : 'Chưa chọn sản phẩm'}
            </Button>
          </div>
        </>}
      </section>
    </div>
  );
}
