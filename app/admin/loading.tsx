export default function Loading() {
  return (
    <div
      className="wrap blockspace cards animate-pulse"
      role="status"
      aria-label="Loading"
    >
      {[1, 2, 3].map((n) => (
        <div className="light h-80" key={n} />
      ))}
    </div>
  );
}
