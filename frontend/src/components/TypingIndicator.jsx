export default function TypingIndicator({ names = [] }) {
  if (!names.length) return null;
  return <div className="typing-line"><span>{names.join(', ')} typing</span><b /><b /><b /></div>;
}
