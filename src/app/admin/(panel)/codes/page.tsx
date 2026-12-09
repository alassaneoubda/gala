import type { Metadata } from "next";
import { ActionButton } from "@/components/admin/action-button";
import { formatDateTime, PageTitle, Panel } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/services/admin-auth";
import { getSettings } from "@/server/services/settings";
import { codeBatches } from "@/server/services/votes";
import { revokeCodesAction } from "../../actions";
import { CodeGenerator } from "./code-generator";

export const metadata: Metadata = { title: "Codes" };
export const instant = false;

export default async function CodesPage() {
  await requireAdminPage();
  const [batches, settings] = await Promise.all([codeBatches(), getSettings()]);

  return (
    <>
      <PageTitle
        title="Codes de vote"
        lead="Solution de secours si WhatsApp pose problème. Chaque code permet un seul vote. Active le vote par code dans les Réglages."
      />
      {settings.voteMode === "WHATSAPP" ? (
        <p className="mb-6 border-l-4 border-salmon bg-beige px-4 py-3 text-[14px]">
          Le vote par code est actuellement désactivé (mode WhatsApp seul). Les codes générés ne serviront qu&apos;une fois le mode
          « Codes » ou « WhatsApp et codes » choisi dans les Réglages.
        </p>
      ) : null}
      <div className="space-y-6">
        <Panel title="Générer un lot">
          <CodeGenerator />
        </Panel>
        <Panel title="Lots existants">
          {batches.length === 0 ? (
            <p className="text-[15px]">Aucun code généré.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="border-b-2 border-mocha/20 text-[12px] font-bold uppercase tracking-[0.1em]">
                    <th scope="col" className="py-2.5 pr-3">Lot</th>
                    <th scope="col" className="py-2.5 pr-3">Créé</th>
                    <th scope="col" className="py-2.5 pr-3 text-right">Codes</th>
                    <th scope="col" className="py-2.5 pr-3 text-right">Utilisés</th>
                    <th scope="col" className="py-2.5 pr-3 text-right">Révoqués</th>
                    <th scope="col" className="py-2.5"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((b) => {
                    const revocable = b.total - b.used - b.revoked;
                    return (
                      <tr key={b.batch} className="border-b border-mocha/10 align-top">
                        <td className="py-3 pr-3 font-semibold">{b.batch}</td>
                        <td className="py-3 pr-3">{formatDateTime(b.createdAt)}</td>
                        <td className="py-3 pr-3 text-right tabular">{b.total}</td>
                        <td className="py-3 pr-3 text-right tabular">{b.used}</td>
                        <td className="py-3 pr-3 text-right tabular">{b.revoked}</td>
                        <td className="py-3 text-right">
                          {revocable > 0 ? (
                            <ActionButton
                              run={revokeCodesAction.bind(null, b.batch)}
                              size="sm"
                              variant="quiet"
                              confirm={`Révoquer ${revocable} code${revocable > 1 ? "s" : ""} ?`}
                            >
                              Révoquer les non utilisés
                            </ActionButton>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
