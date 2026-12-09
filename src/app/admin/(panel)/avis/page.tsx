import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/admin/action-button";
import { formatDateTime, PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/services/admin-auth";
import { listDeletedReviews, listPublicReviews, reviewCounts } from "@/server/services/reviews";
import { restoreReviewAction } from "../../actions";
import { DeleteReview } from "./delete-review";

export const metadata: Metadata = { title: "Avis" };
export const instant = false;

export default async function AdminReviewsPage({ searchParams }: PageProps<"/admin/avis">) {
  await requireAdminPage();
  const { vue } = await searchParams;
  const deletedView = vue === "supprimes";
  const counts = await reviewCounts();

  const tab = (href: string, label: string, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-11 items-center px-5 text-[13px] font-bold uppercase tracking-[0.08em] ${
        active ? "bg-mocha text-ivory" : "text-mocha hover:bg-mocha/10"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <>
      <PageTitle title="Avis" lead="Un avis supprimé disparaît du site public en quelques secondes. Il reste dans l'historique et peut être rétabli." />
      <nav aria-label="Filtrer les avis" className="mb-6 inline-flex border-2 border-mocha">
        {tab("/admin/avis", `Publiés (${counts.published})`, !deletedView)}
        {tab("/admin/avis?vue=supprimes", `Historique des suppressions (${counts.deleted})`, deletedView)}
      </nav>
      {deletedView ? <DeletedList /> : <PublishedList />}
    </>
  );
}

async function PublishedList() {
  const reviews = await listPublicReviews(200);
  if (reviews.length === 0) return <Empty>Aucun avis publié.</Empty>;
  return (
    <ul className="space-y-3">
      {reviews.map((r) => (
        <li key={r.id} className="bg-beige p-5">
          <p className="whitespace-pre-line text-[15px] leading-relaxed [overflow-wrap:anywhere]">{r.content}</p>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-salmon">{formatDateTime(r.createdAt)}</p>
            <DeleteReview id={r.id} />
          </div>
        </li>
      ))}
    </ul>
  );
}

async function DeletedList() {
  const reviews = await listDeletedReviews(200);
  if (reviews.length === 0) return <Empty>Aucun avis supprimé.</Empty>;
  return (
    <ul className="space-y-3">
      {reviews.map((r) => (
        <li key={r.id} className="border-2 border-mocha/15 p-5">
          <p className="whitespace-pre-line text-[15px] leading-relaxed text-mocha/80 line-through decoration-mocha/30 [overflow-wrap:anywhere]">
            {r.content}
          </p>
          <dl className="mt-4 grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2">
            <div>
              <dt className="inline font-semibold">Publié : </dt>
              <dd className="inline">{formatDateTime(r.createdAt)}</dd>
            </div>
            <div>
              <dt className="inline font-semibold">Supprimé : </dt>
              <dd className="inline">
                {r.deletedAt ? formatDateTime(r.deletedAt) : "—"}
                {r.deletedBy ? ` par ${r.deletedBy.username}` : ""}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="inline font-semibold">Motif : </dt>
              <dd className="inline">{r.deleteReason || "non précisé"}</dd>
            </div>
          </dl>
          <div className="mt-4">
            <ActionButton run={restoreReviewAction.bind(null, r.id)} size="sm" confirm="Republier cet avis ?">
              Rétablir
            </ActionButton>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="border-2 border-dashed border-mocha/25 px-5 py-12 text-center text-[15px]">{children}</p>;
}
