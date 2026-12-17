export default function Tags({ items = [], onClick }) {
  if (!items.length) return null;
  return (
    <ul className="tags">
      {items.map((t) => (
        <li key={t}>{onClick ? <button type="button" onClick={() => onClick(t)}>{t}</button> : <span>{t}</span>}</li>
      ))}
    </ul>
  );
}
