
import {visualResourceSummary} from './mediaSummary.ts';

export function visibleVisualText(text: string) {
  return visualResourceSummary(text);
}

export default function VisualDetails({text, label = 'Visual summary'}: {text: string; label?: string}) {
  const content = visibleVisualText(text);
  if(!content)return null;
  return <div className="visual-details">
    {label&&<span>{label}</span>}
    {content&&<p className="recording-transcript">{content}</p>}
  </div>;
}
