
export function visibleVisualText(text: string) {
  return text
    .replace(/^\s*(?:AI-generated visual description \([^)]*\):|Possible detailed visual description\s*\([^)]*\);?)\s*/i, '')
    .split(/\r?\n/)
    .filter(line => !/^\s*Review suggested:/i.test(line))
    .join('\n')
    .trim();
}

export default function VisualDetails({text, label = 'Generated visual details'}: {text: string; label?: string}) {
  const review = text.split(/\r?\n/)
    .filter(line => /^\s*Review suggested:/i.test(line))
    .map(line => line.replace(/^\s*Review suggested:\s*/i, '').trim())
    .filter(Boolean)
    .join(' · ');
  const content = visibleVisualText(text);
  return <div className="visual-details">
    <span>{label}</span>
    {review&&<small className="visual-review-note" role="status">Review suggested: {review}</small>}
    {content&&<p className="recording-transcript">{content}</p>}
  </div>;
}
