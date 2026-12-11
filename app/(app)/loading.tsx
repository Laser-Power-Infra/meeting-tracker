export default function Loading() {
  return (
    <main aria-busy="true">
      <span className="vh">Loading</span>
      <div className="skel title" />
      {[0, 1, 2, 3, 4].map((i) => <div className="skel" key={i} />)}
    </main>
  );
}
