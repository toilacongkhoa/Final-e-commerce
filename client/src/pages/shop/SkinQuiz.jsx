// TODO(SV2, tuần 2): hiển thị routine (sản phẩm theo từng bước) khi API trả về, nút "Thêm cả routine vào giỏ".
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api, errorMessage } from '../../lib/api';
import { getSessionId, track } from '../../lib/tracker';
import { CONCERN_LABEL, SKIN_LABEL } from '../../lib/format';
import Seo from '../../components/Seo';

export default function SkinQuiz() {
  const { data: questions } = useQuery({ queryKey: ['quiz'], queryFn: () => api.get('/quiz/questions').then((r) => r.data) });
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({ concerns: [] });
  const submit = useMutation({
    mutationFn: () => api.post('/quiz/submit', { sessionId: getSessionId(), answers }).then((r) => r.data),
    onSuccess: (r) => track('quiz_complete', { skin_type: r.skinType, concerns: r.concerns }),
  });

  if (!questions) return <p className="text-gray-500">Đang tải...</p>;
  const q = questions[step];
  const last = step === questions.length - 1;

  const choose = (optId) => {
    if (step === 0 && !answers.q1) track('quiz_start');
    if (q.multiple) {
      const list = answers.concerns.includes(optId) ? answers.concerns.filter((x) => x !== optId) : [...answers.concerns, optId];
      setAnswers({ ...answers, concerns: list });
    } else {
      setAnswers({ ...answers, [q.id]: optId });
      if (!last) setStep(step + 1);
    }
  };

  if (submit.data) {
    const r = submit.data;
    return (
      <div className="card mx-auto max-w-xl space-y-4 p-8 text-center">
        <Seo title="Kết quả Skin Quiz" />
        <p className="text-gray-500">Loại da của bạn</p>
        <h1 className="text-3xl font-bold text-brand-700">{SKIN_LABEL[r.skinType]}</h1>
        {r.concerns.length > 0 && <p>Vấn đề cần cải thiện: {r.concerns.map((c) => CONCERN_LABEL[c]).join(', ')}</p>}
        <Link to={`/san-pham?skin=${r.skinType}`} className="btn-primary">Xem sản phẩm phù hợp</Link>
      </div>
    );
  }

  return (
    <div className="card mx-auto max-w-xl space-y-5 p-8">
      <Seo title="Skin Quiz: Trắc nghiệm loại da" description="Trả lời 8 câu hỏi để biết loại da và nhận routine chăm sóc da phù hợp." />
      <div className="h-2 rounded-full bg-gray-100"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${((step + 1) / questions.length) * 100}%` }} /></div>
      <p className="text-sm text-gray-500">Câu {step + 1}/{questions.length}</p>
      <h1 className="text-xl font-semibold">{q.text}</h1>
      <div className="space-y-2">
        {q.options.map((o) => {
          const active = q.multiple ? answers.concerns.includes(o.id) : answers[q.id] === o.id;
          return (
            <button key={o.id} onClick={() => choose(o.id)}
              className={`w-full rounded-lg border px-4 py-3 text-left text-sm ${active ? 'border-brand-500 bg-brand-50' : 'border-gray-200 hover:border-gray-400'}`}>
              {o.text}
            </button>
          );
        })}
      </div>
      <div className="flex justify-between">
        <button className="btn-outline" disabled={step === 0} onClick={() => setStep(step - 1)}>Quay lại</button>
        {last && <button className="btn-primary" disabled={submit.isPending} onClick={() => submit.mutate()}>Xem kết quả</button>}
      </div>
      {submit.isError && <p className="text-sm text-red-600">{errorMessage(submit.error)}</p>}
    </div>
  );
}
