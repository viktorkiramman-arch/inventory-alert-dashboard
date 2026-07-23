"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="page"><div className="card empty"><h2>Something went wrong</h2><p>The page could not be loaded. No inventory change was committed by this failed request.</p><button className="button button-primary" onClick={reset}>Try again</button></div></div>;
}
