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
import { details, responseText } from './quiz/quizDetails';
import { needsZoneQuestion, ZONE_QUESTION } from '../../../../shared/quizFollowUp.mjs';
import './Quiz.css';

const phases = ['Quan sát làn da', 'Phản ứng và thói quen', 'Mục tiêu chăm sóc', 'Xem lại'];

function QuizSidebar({ phase }) {
  return (
    <div className="quiz-sidebar">
      <div>
        <p className="quiz-name">Skin Quiz</p>
        <p className="quiz-duration">Khoảng 2 phút</p>
      </div>
      <ol className="quiz-phases" aria-label="Các phần của Skin Quiz">
        {phases.map((label, index) => (
          <li key={label} aria-current={index === phase ? 'step' : undefined} data-complete={index < phase}>
            <span aria-hidden="true" />
            {label}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Question({ question, answers, choose }) {
  const { id, multiple, options, text } = question;
  const { hint } = details[id];
  return (
    <div className="quiz-step">
      <h1 id="quiz-title" tabIndex={-1} className="store-heading">
        {text.replace(' (không bôi gì)', '').replace(' (chọn nhiều)', '')}
      </h1>
      {id === 'q4' ? (
        <figure className="quiz-zone" id="quiz-hint">
          <span className="quiz-zone-face" aria-hidden="true"><i /><b /></span>
          <figcaption><strong>Vùng chữ T</strong><span>Trán, dọc sống mũi và cằm.</span></figcaption>
        </figure>
      ) : <p id="quiz-hint" className="quiz-hint">{hint}</p>}
      <fieldset className="quiz-options" data-multiple={multiple}
        aria-labelledby="quiz-title" aria-describedby="quiz-hint">
        {options.map((option) => (
          <label key={option.id}>
            <input name={id} type={multiple ? 'checkbox' : 'radio'} value={option.id}
              checked={multiple ? answers[id].includes(option.id) : answers[id] === option.id}
              onChange={() => choose(option.id)} />
            <span>{option.text}</span>
          </label>
        ))}
      </fieldset>
      {multiple && <p className="quiz-count" role="status">{answers[id].length} mục đã chọn</p>}
    </div>
  );
}

function Review({ questions, answers, edit, disabled }) {
  return (
    <div className="quiz-step">
      <h1 id="quiz-title" tabIndex={-1} className="store-heading">Xem lại lựa chọn</h1>
      <p className="quiz-hint">Chạm vào câu trả lời bạn muốn sửa trước khi xem kết quả.</p>
      <ol className="quiz-review">
        {questions.map((question) => (
          <li key={question.id}>
            <button disabled={disabled} onClick={() => edit(question.id)}>
              <span><small>{details[question.id].topic}</small>{responseText(question, answers)}</span>
              <span className="quiz-review-edit" aria-hidden="true">Sửa</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function SkinQuiz() {
  const quiz = useQuery({ queryKey: ['quiz'], queryFn: () => api.get('/quiz/questions').then((r) => r.data) });
  const [step, setStep] = useShopDraft('quizStep', 'q1');
  const [answers, setAnswers] = useShopDraft('quizAnswers', { concerns: [] });
  const [submission, setSubmission] = useShopDraft('quizSubmission', null);
  const [editing, setEditing] = useShopDraft('quizEditing', false);
  const [choices, setChoices] = useShopDraft('quizChoices', {});
  const section = useRef(null);
  const lastView = useRef(null);
  const baseQuestions = quiz.data ?? [];
  const followUp = needsZoneQuestion(answers);
  const questions = followUp
    ? baseQuestions.flatMap((question) => question.id === 'q4' ? [question, ZONE_QUESTION] : [question])
    : baseQuestions;
  const result = step === 'result' ? submission?.data : null;
  const reviewing = step === 'review' || (baseQuestions.length > 0 && step === baseQuestions.length);
  const stepId = typeof step === 'number' ? baseQuestions[step]?.id : step;
  const index = Math.max(0, questions.findIndex(({ id }) => id === stepId));
  const unchanged = submission && questions.every(({ id, multiple }) => {
    const previous = submission.answers[id];
    return multiple
      ? previous.length === answers[id].length && previous.every((value) => answers[id].includes(value))
      : previous === answers[id];
  });
  const q = questions[index];
  const submit = useMutation({
    mutationFn: () => {
      const { oilZone, ...base } = answers;
      const payload = followUp ? { ...base, oilZone } : base;
      return api.post('/quiz/submit', { sessionId: getSessionId(), answers: payload }).then((r) => r.data);
    },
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
  const view = result ? 'result' : reviewing ? 'review' : q?.id;
  useLayoutEffect(() => {
    if (lastView.current && lastView.current !== view) {
      section.current?.querySelector('h1')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
    lastView.current = view;
  }, [view]);

  function reset() {
    confirmAction('Làm lại Skin Quiz?', 'Bạn sẽ bắt đầu từ câu đầu tiên và bỏ các lựa chọn hiện tại.', 'Làm lại', () => {
      setStep('q1');
      setAnswers({ concerns: [] });
      setSubmission(null);
      setEditing(false);
      setChoices({});
      submit.reset();
    });
  }

  function goTo(id, edit = false) {
    submit.reset();
    setEditing(edit);
    setStep(id);
  }

  function choose(id) {
    if (q.id === 'q1' && !answers.q1) track('quiz_start');
    const value = answers[q.id];
    const next = q.multiple
      ? value.includes(id) ? value.filter((x) => x !== id) : [...value, id]
      : id;
    const updated = { ...answers, [q.id]: next };
    if ((q.id === 'q1' || q.id === 'q4') && value !== next) delete updated.oilZone;
    setAnswers(updated);
  }

  if (!questions.length && quiz.isError) return <p className="store-status">Chưa tải được câu hỏi. <button className="store-text-link" onClick={() => quiz.refetch()}>Thử lại</button></p>;
  if (!questions.length) return <p className="store-status" role="status">Đang tải câu hỏi…</p>;
  if (result) return (
    <div ref={section}>
      <Routine result={result} answers={answers} questions={questions} choices={choices} setChoices={setChoices}
        reset={reset} edit={() => goTo('review')} />
    </div>
  );

  const currentQuestion = index + 1;
  const phase = reviewing ? 3 : q.multiple ? 2 : index < 4 || q.id === ZONE_QUESTION.id ? 0 : 1;
  const complete = questions.every(({ id, multiple }) => multiple || answers[id]);
  const next = questions[index + 1]?.id ?? 'review';
  function continueQuiz() {
    if (!editing) return goTo(next);
    if (followUp && !answers.oilZone) return goTo(ZONE_QUESTION.id, true);
    goTo('review');
  }
  return (
    <section className="gl-quiz" aria-labelledby="quiz-title" ref={section}>
      <Seo />
      <QuizSidebar phase={phase} />
      <div className="quiz-pane">
        <div className="quiz-track">
          <div className="quiz-track-label">
            <span>{reviewing ? 'Kiểm tra trước khi gửi' : details[q.id].topic}</span>
            <span>{reviewing ? `${questions.length} câu hỏi` : `Câu ${currentQuestion} / ${questions.length}`}</span>
          </div>
          <div className="quiz-progress" aria-hidden="true">
            {questions.map(({ id }, i) => <span key={id} data-complete={reviewing || i < index} data-current={!reviewing && i === index} />)}
          </div>
        </div>
        {reviewing
          ? <Review questions={questions} answers={answers} edit={(i) => goTo(i, true)} disabled={submit.isPending} />
          : <Question key={q.id} question={q} answers={answers} choose={choose} />}
        <div className="quiz-actions">
          {!editing && (reviewing || index > 0) && <button className="quiz-back" disabled={submit.isPending}
            onClick={() => goTo(reviewing ? questions.at(-1).id : questions[index - 1].id)}>← Quay lại</button>}
          {reviewing
            ? <Button primary disabled={!complete || submit.isPending} onClick={() => unchanged ? goTo('result') : submit.mutate()}>
              {submit.isPending ? 'Đang tổng hợp…' : unchanged ? 'Trở về kết quả' : 'Xem kết quả ↗'}
            </Button>
            : <Button key={q.id} primary disabled={!q.multiple && !answers[q.id]}
              onClick={continueQuiz}>
              {editing ? 'Xong' : next === 'review' ? 'Xem lại' : 'Tiếp tục'} <span aria-hidden="true">→</span>
            </Button>}
        </div>
        {submit.isError && <p role="alert">{errorMessage(submit.error)}</p>}
      </div>
    </section>
  );
}
