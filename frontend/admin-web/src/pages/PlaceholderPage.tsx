export default function PlaceholderPage({ title, note }: { title: string; note: string }) {
  return (
    <>
      <div className="page-head">
        <div><h2>{title}</h2><p>{note}</p></div>
      </div>
      <div className="card">
        <div className="empty">
          <h3>Coming next</h3>
          <p>This module is scaffolded in the API. The UI is on the roadmap for the next iteration.</p>
        </div>
      </div>
    </>
  );
}
