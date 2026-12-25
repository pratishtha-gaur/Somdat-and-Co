"use client";
export default function Failure({ reset }: { reset: () => void }) {
  return (
    <main className="wrap blockspace">
      <h1>We couldn’t load this page</h1>
      <button onClick={reset} className="btn">
        Try again
      </button>
    </main>
  );
}
