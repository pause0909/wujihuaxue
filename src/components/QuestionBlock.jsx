import { QuizOption } from './dawnui';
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
          let optState = 'idle';
          if (answered) {
            if (index === question.answer) optState = 'correct';
            else if (index === selected) optState = 'wrong';
            else optState = 'dim';
          }

          return (
            <QuizOption
              key={index}
              letter={String.fromCharCode(65 + index)}
              state={optState}
              animateBounce={optState === 'correct' && isRight}
              disabled={answered}
              onClick={() => onAnswer(index)}
            >
              <ChemText text={option} />
            </QuizOption>
          );
        })}
      </div>

      {answered && (
        <div className={`feedback quiz-explain-slide ${isRight ? '' : 'wrong'}`}>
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
