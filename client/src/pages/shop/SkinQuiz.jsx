import useShopDraft from '../../hooks/useShopDraft';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api, errorMessage } from '../../lib/api';
import { getSessionId, track } from '../../lib/tracker';
import { useAuth } from '../../store/auth';
import Seo from '../../components/Seo';
import Button from '../../components/ui/Button';
import Routine from './Routine';
import './Quiz.css';

const photos = ['cleanser', 'glow', 'serum', 'makeup', 'moisturizer', 'toner', 'sunscreen', 'mask'];

export default function SkinQuiz() {
  const quiz = useQuery({ queryKey: ['quiz'], queryFn: () => api.get('/quiz/questions').then((r) => r.data) });
  const [step, setStep] = useShopDraft('quizStep', 0);
  const [answers, setAnswers] = useShopDraft('quizAnswers', { concerns: [] });
  const [result, setResult] = useShopDraft('quizResult', null);
  const [day, setDay] = useShopDraft('quizDay', true);
  const submit = useMutation({
    mutationFn: () => api.post('/quiz/submit', { sessionId: getSessionId(), answers }).then((r) => r.data),
    onSuccess: (data) => {
      const { skinType, concerns } = data;
      setResult(data);
      track('quiz_complete', { skin_type: skinType, concerns });
      useAuth.setState(({ user }) => ({ user: user && { ...user, skinType } }));
      window.scrollTo(0, 0);
    },
  });

  function reset() {
    setStep(0);
    setAnswers({ concerns: [] });
    setResult(null);
    setDay(true);
    submit.reset();
    window.scrollTo(0, 0);
  }

  if (result) return <Routine result={result} reset={reset} day={day} setDay={setDay} />;
  if (quiz.isError) return <p className="store-status">Chưa tải được câu hỏi. <button className="store-text-link" onClick={() => quiz.refetch()}>Thử lại</button></p>;
  if (quiz.isPending) return <p className="store-status">Đang tải câu hỏi…</p>;
  const q = quiz.data[step];
  const last = step === quiz.data.length - 1;
  function choose(id) {
    if (!step && !answers.q1) track('quiz_start');
    if (q.multiple) {
      const chosen = answers.concerns;
      setAnswers({ ...answers, concerns: chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id] });
    } else {
      setAnswers({ ...answers, [q.id]: id });
      if (!last) setStep(step + 1);
    }
  }

  return (
    <section className="gl-split gl-quiz">
      <Seo title="Skin Quiz · Tìm hiểu làn da" description="Trả lời 8 câu hỏi để tìm sản phẩm theo loại da." />
      <div className="gl-visual">
        <img key={step} src={`/storefront/edit-${photos[step] ?? 'glow'}.webp`} alt="" />
      </div>
      <div className="gl-pane">
        <div className="gl-form">
          <div className="gl-label gl-row">Skin Quiz<span>0{step + 1} / 0{quiz.data.length}</span></div>
          <div className="quiz-progress"><span style={{ width: (step + 1) * 100 / quiz.data.length + '%' }} /></div>
          <div className="quiz-step" key={q.id}>
            <h1 className="store-heading" aria-live="polite">{q.text}</h1>
            {q.multiple && <p className="gl-note">Bạn có thể chọn nhiều mục hoặc bỏ qua.</p>}
            {q.options.map(({ id, text }) => (
              <button type="button" key={id} disabled={submit.isPending}
                aria-pressed={q.multiple ? answers.concerns.includes(id) : answers[q.id] === id}
                onClick={() => choose(id)}>{text}<span aria-hidden="true" /></button>
            ))}
          </div>
          <div className="gl-row">
            {step > 0 && <button type="button" disabled={submit.isPending} onClick={() => setStep(step - 1)}>← Quay lại</button>}
            {last && <Button primary disabled={submit.isPending} onClick={() => submit.mutate()}>
              {submit.isPending ? 'Đang chấm…' : 'Xem kết quả ↗'}
            </Button>}
          </div>
          {submit.isError && <p role="alert">{errorMessage(submit.error)}</p>}
        </div>
      </div>
    </section>
  );
}
