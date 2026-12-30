export default function Field({ label, ...input }) {
  return <label className="field">{label}<input required {...input} /></label>;
}
