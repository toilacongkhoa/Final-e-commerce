import { useLayoutEffect, useRef } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import useShopDraft from '../../hooks/useShopDraft';
import { api, errorMessage } from '../../lib/api';
import { getSessionId, track } from '../../lib/tracker';
import { useAuth } from '../../store/auth';
import { confirmAction } from '../../store/feedback';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';
import Routine from './Routine';
import SkinIllustration from './quiz/SkinIllustration';
import { details, responseText, twoDigits } from './quiz/quizDetails';
import './Quiz.css';

function Question({ question, answers, choose }) {
  const { id, multiple, options, text } = question;
  const { art, hint } = details[id];
  return (
    <div className="quiz-step" key={id}>
      <h1 id="quiz-title" tabIndex={-1} className="store-heading">
        {text.replace(' (không bôi gì)', '').replace(' (chọn nhiều)', '')}
      </h1>
      <p id="quiz-hint" className="quiz-hint">{hint}</p>
      <fieldset className="quiz-options" data-layout={multiple ? 'multi' : options.length === 3 ? 'rows' : 'grid'}
        aria-labelledby="quiz-title" aria-describedby="quiz-hint">
        {options.map((option) => (
          <label key={option.id}>
            <input name={id} type={multiple ? 'checkbox' : 'radio'} value={option.id}
              checked={multiple ? answers[id].includes(option.id) : answers[id] === option.id}
              onChange={() => choose(option.id)} />
            <SkinIllustration kind={art[option.id]} />
            {option.text}
          </label>
        ))}
      </fieldset>
    </div>
  );
}

function Review({ questions, answers, edit, disabled }) {
  return (
    <div className="quiz-step">
      <h1 id="quiz-title" tabIndex={-1} className="store-heading">Xem lại lựa chọn</h1>
      <p className="quiz-hint">Chạm vào câu trả lời bạn muốn sửa trước khi xem kết quả.</p>
      <ol className="quiz-review">
        {questions.map((question, index) => (
          <li key={question.id}>
            <button disabled={disabled} onClick={() => edit(index)}>
              <span>{twoDigits(index + 1)}</span>
              <span><small>{details[question.id].topic}</small>{responseText(question, answers)}</span>
              <span aria-hidden="true">↗</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function SkinQuiz() {
  const quiz = useQuery({ queryKey: ['quiz'], queryFn: () => api.get('/quiz/questions').then((r) => r.data) });
  const [step, setStep] = useShopDraft('quizStep', 0);
  const [answers, setAnswers] = useShopDraft('quizAnswers', { concerns: [] });
  const [submission, setSubmission] = useShopDraft('quizSubmission', null);
  const [editing, setEditing] = useShopDraft('quizEditing', false);
  const [choices, setChoices] = useShopDraft('quizChoices', {});
  const section = useRef(null);
  const lastView = useRef(null);
  const questions = quiz.data ?? [];
  const result = step === 'result' ? submission?.data : null;
  const reviewing = step === questions.length;
  const unchanged = submission && questions.every(({ id, multiple }) => {
    const previous = submission.answers[id];
    return multiple
      ? previous.length === answers[id].length && previous.every((value) => answers[id].includes(value))
      : previous === answers[id];
  });
  const q = questions[step];
  const submit = useMutation({
    mutationFn: () => api.post('/quiz/submit', { sessionId: getSessionId(), answers }).then((r) => r.data),
    onSuccess: (data) => {
      const { skinType, concerns } = data;
      setSubmission({ data, answers });
      setStep('result');
      setChoices({});
      track('quiz_complete', { skin_type: skinType, concerns });
      useAuth.setState(({ user }) => ({ user: user && { ...user, skinType } }));
    },
  });

  // Move focus on step changes, without disturbing the saved scroll position on product returns.
  const view = result ? 'result' : questions.length ? step : null;
  useLayoutEffect(() => {
    if (lastView.current !== null && lastView.current !== view) {
      section.current?.querySelector('h1')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    lastView.current = view;
  }, [view]);

  function reset() {
    confirmAction('Làm lại Skin Quiz?', 'Bạn sẽ bắt đầu từ câu đầu tiên và bỏ các lựa chọn hiện tại.', 'Làm lại', () => {
      setStep(0);
      setAnswers({ concerns: [] });
      setSubmission(null);
      setEditing(false);
      setChoices({});
      submit.reset();
    });
  }

  function goTo(index, edit = false) {
    submit.reset();
    setEditing(edit);
    setStep(index);
  }

  function choose(id) {
    if (!step && !answers.q1) track('quiz_start');
    const value = answers[q.id];
    const next = q.multiple
      ? value.includes(id) ? value.filter((x) => x !== id) : [...value, id]
      : id;
    setAnswers({ ...answers, [q.id]: next });
  }

  if (!questions.length && quiz.isError) return <p className="store-status">Chưa tải được câu hỏi. <button className="store-text-link" onClick={() => quiz.refetch()}>Thử lại</button></p>;
  if (!questions.length) return <p className="store-status" role="status">Đang tải câu hỏi…</p>;
  if (result) return (
    <div ref={section}>
      <Routine result={result} answers={answers} questions={questions} choices={choices} setChoices={setChoices}
        reset={reset} edit={() => goTo(questions.length)} />
    </div>
  );

  const photo = reviewing ? 'routine' : details[q.id].photo;
  const complete = questions.every(({ id, multiple }) => multiple || answers[id]);
  return (
    <section className="gl-split gl-quiz" ref={section}>
      <Seo title="Skin Quiz · Tìm hiểu làn da" description="Trả lời 8 câu hỏi để tìm sản phẩm theo loại da." />
      <div className="quiz-photo">
        <img key={photo} src={'/storefront/' + photo + '.webp'} alt="" />
        <div>
          <strong>skin quiz<span>.</span></strong>
          <p>{questions.length} câu hỏi <span>·</span> Khoảng 2 phút</p>
        </div>
      </div>
      <div className="quiz-pane">
        <div className="quiz-track">
          <div className="gl-label gl-row">
            {reviewing ? 'Skin Quiz' : details[q.id].topic}
            <span>{twoDigits(Math.min(step + 1, questions.length))} / {twoDigits(questions.length)}</span>
          </div>
          <div className="quiz-progress" aria-hidden="true">
            {questions.map(({ id }, i) => <span key={id} data-active={i <= step} />)}
          </div>
        </div>
        {reviewing
          ? <Review questions={questions} answers={answers} edit={(i) => goTo(i, true)} disabled={submit.isPending} />
          : <Question question={q} answers={answers} choose={choose} />}
        <div className="quiz-actions">
          {!editing && step > 0 && <button className="quiz-back" disabled={submit.isPending}
            onClick={() => goTo(step - 1)}>← Quay lại</button>}
          {q?.multiple && <span className="quiz-count" role="status">{answers.concerns.length} đã chọn</span>}
          {reviewing
            ? <Button primary disabled={!complete || submit.isPending} onClick={() => unchanged ? goTo('result') : submit.mutate()}>
              {submit.isPending ? 'Đang tổng hợp…' : unchanged ? 'Trở về kết quả' : 'Xem kết quả ↗'}
            </Button>
            : <Button key={q.id} primary disabled={!q.multiple && !answers[q.id]}
              onClick={() => goTo(editing ? questions.length : step + 1)}>
              {editing ? 'Xong' : step + 1 === questions.length ? 'Xem lại' : 'Tiếp tục'} <span aria-hidden="true">→</span>
            </Button>}
        </div>
        {submit.isError && <p role="alert">{errorMessage(submit.error)}</p>}
      </div>
    </section>
  );
}
