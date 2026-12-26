export default function ExampleBlock({ example, visibleCount, onReveal }) {
  if (!example) {
    return <p className="notice">例题尚未加载。</p>;
  }

  const steps = Array.isArray(example.steps) ? example.steps : [];
  const visibleSteps = steps.slice(0, visibleCount);
  const showAnswer = visibleCount > steps.length;

  return (
    <div className="example-box">
      <p className="question">{example.question}</p>
      <p className="source">出处：{example.source}</p>
      <ol className="example-steps">
        {visibleSteps.map((step, index) => (
          <li key={index} data-step={index + 1}>
            {step}
          </li>
        ))}
      </ol>
      {showAnswer && (
        <div className="feedback">
          <strong>结果</strong>
          <br />
          {example.answer}
        </div>
      )}
      {visibleCount <= steps.length ? (
        <button className="button secondary" type="button" onClick={onReveal}>
          {visibleCount < steps.length ? '揭晓下一步' : '查看最终答案'} ↓
        </button>
      ) : (
        <span className="notice">跟做完成，现在试试下面的题。</span>
      )}
    </div>
  );
}
