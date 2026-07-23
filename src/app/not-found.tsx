import Link from "next/link";

export default function NotFound() {
  return <div className="page"><div className="card empty"><h2>Record not found</h2><p>The item may have been removed, archived, or belongs to another business.</p><Link className="button button-primary" href="/products">Return to products</Link></div></div>;
}
