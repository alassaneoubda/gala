import type { Metadata } from "next";
import { requireAdminPage } from "@/server/services/admin-auth";
import { reviewCounts } from "@/server/services/reviews";
import { getSettings } from "@/server/services/settings";
import { getResults } from "@/server/services/votes";
import { integrationStatus } from "@/server/env";
import { PageTitle } from "@/components/admin/ui";
import { LiveDashboard } from "./live-dashboard";

export const metadata: Metadata = { title: "Tableau de bord" };
export const instant = false;

export default async function DashboardPage() {
  await requireAdminPage();
  const [results, reviews, settings] = await Promise.all([getResults(), reviewCounts(), getSettings()]);
  const integrations = integrationStatus();

  const warnings: string[] = [];
  if (settings.voteMode !== "CODE") {
    if (!settings.galaWhatsappNumber) warnings.push("Le numéro WhatsApp du gala n'est pas renseigné (Réglages) : le vote par WhatsApp est impossible.");
    if (!integrations.whatsappApi) warnings.push("L'API WhatsApp n'est pas configurée sur le serveur : les messages de vote ne seront pas reçus (voir README).");
  }
  if (!settings.whatsappChannelUrl) warnings.push("Le lien de la chaîne WhatsApp (photos & vidéos) n'est pas renseigné : le bouton affiche « bientôt ».");
  if (!integrations.turnstile) warnings.push("Cloudflare Turnstile n'est pas configuré : la protection anti-robot est désactivée.");

  return (
    <>
      <PageTitle title="Tableau de bord" lead="Les chiffres se mettent à jour tout seuls toutes les 4 secondes." />
      <LiveDashboard
        initial={{ ...results, reviews }}
        voteOpen={settings.voteOpen}
        voteMode={settings.voteMode}
        reviewsOpen={settings.reviewsOpen}
        maxParticipants={settings.maxParticipants}
        warnings={warnings}
      />
    </>
  );
}
