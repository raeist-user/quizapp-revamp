export default function Field({ label, ...input }) {
  return (
    <label className="field"><input required placeholder=" " {...input} /><span>{label}</span>
      {input.name === 'username' && <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" /><path className="yes" d="M7 12.5l3.5 3.5L17 9" /><path className="no" d="M8 8l8 8M16 8l-8 8" />
      </svg>}
    </label>
  );
}
