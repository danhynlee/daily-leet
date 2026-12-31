// Shows `code` and **bold** in content text.
export function Rich({ text }: { text: string }) {
  return text.split(/(`[^`]+`|\*\*.+?\*\*)/).map((part, i) =>
    part.startsWith('`') && part.length > 1 ? <code key={i}>{part.slice(1, -1)}</code>
    : part.startsWith('**') && part.length > 4 ? <b key={i}>{part.slice(2, -2)}</b>
    : part)
}
