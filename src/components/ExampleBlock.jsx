import { CheckCircle2, ChevronDown } from 'lucide-react';
import { KeyPressButton, StepProgress } from './dawnui';
import { ChemText } from '../utils/katex';

export default function ExampleBlock({ example, visibleCount, onReveal }) {
  if (!example) {
    return <p className="notice">例题尚未加载。</p>;
  }

  const steps = Array.isArray(example.steps) ? example.steps : [];
  const visibleSteps = steps.slice(0, visibleCount);
  const showAnswer = visibleCount > steps.length;

  const statuses = steps.map((_, idx) => {
    if (idx < visibleCount) return 'done';
    if (idx === visibleCount) return 'current';
    return 'pending';
  });

  return (
    <div className="example-box">
      <p className="question">
        <ChemText text={example.question} />
      </p>
      <p className="source">
        出处：<ChemText text={example.source} />
      </p>

      {steps.length > 1 && (
        <div style={{ margin: '10px 0 14px', maxWidth: 360 }}>
          <StepProgress statuses={statuses} />
        </div>
      )}

      <ol className="example-steps">
        {visibleSteps.map((step, index) => (
          <li key={index} data-step={index + 1} className="quiz-explain-slide">
            <ChemText text={step} />
          </li>
        ))}
      </ol>
      {showAnswer && (
        <div className="feedback quiz-explain-slide">
          <strong>结果</strong>
          <br />
          <ChemText text={example.answer} />
        </div>
      )}
      {visibleCount <= steps.length ? (
        <KeyPressButton variant="secondary" weight="light" size="sm" onClick={onReveal}>
          <span>{visibleCount < steps.length ? '揭晓下一步' : '查看最终答案'}</span>
          <ChevronDown size={15} strokeWidth={2} />
        </KeyPressButton>
      ) : (
        <span
          className="notice"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--dawn-ok-text)' }}
        >
          <CheckCircle2 size={15} strokeWidth={2} />
          <span>跟做完成，现在试试下面的题。</span>
        </span>
      )}
    </div>
  );
}
