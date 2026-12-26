export default function QuestionBlock({ question, selected, onAnswer }) {
  if (!question || !Array.isArray(question.options)) {
    return <p className="notice">此题内容暂不可用。</p>;
  }

  const answered = Number.isInteger(selected);
  const isRight = answered && selected === question.answer;

  return (
    <>
      <p className="question">{question.question}</p>
      <div className="option-grid">
        {question.options.map((option, index) => (
          <button
            key={index}
            type="button"
            className={`option ${selected === index ? 'selected' : ''}`}
            disabled={answered}
            onClick={() => onAnswer(index)}
          >
            <span className="option-letter">{String.fromCharCode(65 + index)}</span>
            <span>{option}</span>
          </button>
        ))}
      </div>
      {answered && (
        <div className={`feedback ${isRight ? '' : 'wrong'}`}>
          <strong>
            {isRight ? '答对了' : '再想一想'} · 正确答案 {String.fromCharCode(65 + question.answer)}
          </strong>
          <br />
          {question.feedback}
        </div>
      )}
    </>
  );
}
