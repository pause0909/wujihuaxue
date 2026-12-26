import { Check, X } from 'lucide-react';
import { ChemText } from '../utils/katex';

export default function QuestionBlock({ question, selected, onAnswer }) {
  if (!question || !Array.isArray(question.options)) {
    return <p className="notice">此题内容暂不可用。</p>;
  }

  const answered = Number.isInteger(selected);
  const isRight = answered && selected === question.answer;

  return (
    <>
      <p className="question">
        <ChemText text={question.question} />
      </p>
      <div className="option-grid">
        {question.options.map((option, index) => {
          let stateCls = '';
          let icon = null;

          if (answered) {
            if (index === question.answer) {
              stateCls = `quiz-opt-correct ${isRight ? 'is-animate-ok' : ''}`;
              icon = (
                <span className="quiz-opt-icon" aria-hidden="true">
                  <Check size={14} strokeWidth={2.6} />
                </span>
              );
            } else if (index === selected) {
              stateCls = 'quiz-opt-wrong';
              icon = (
                <span className="quiz-opt-icon" aria-hidden="true">
                  <X size={14} strokeWidth={2.6} />
                </span>
              );
            } else {
              stateCls = 'quiz-opt-locked-dim';
            }
          }

          return (
            <button
              key={index}
              type="button"
              className={`option ${stateCls}`}
              disabled={answered}
              onClick={() => onAnswer(index)}
            >
              <span className="option-main">
                <span className="option-letter">{String.fromCharCode(65 + index)}</span>
                <ChemText text={option} />
              </span>
              {icon}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className={`feedback ${isRight ? '' : 'wrong'}`}>
          <strong>
            {isRight ? '答对了' : '答错了'} · 正确答案 {String.fromCharCode(65 + question.answer)}
          </strong>
          <br />
          <ChemText text={question.feedback} />
        </div>
      )}
    </>
  );
}
