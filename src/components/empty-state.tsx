import Link from "next/link";

export function EmptyState({ title, description, actionHref, actionLabel }: { title: string; description: string; actionHref?: string; actionLabel?: string }) {
  return <div className="empty"><h2>{title}</h2><p>{description}</p>{actionHref && actionLabel ? <Link className="button button-primary" href={actionHref}>{actionLabel}</Link> : null}</div>;
}
