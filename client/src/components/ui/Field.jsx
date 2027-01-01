export default function Field({ label, children, ...props }) {
  return (
    <label className="gl-field">
      <span>{label}</span>
      {children ?? <input required {...props} />}
    </label>
  );
}
