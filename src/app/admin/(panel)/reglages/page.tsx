import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/ui";
import { integrationStatus } from "@/server/env";
import { requireAdminPage } from "@/server/services/admin-auth";
import { getSettings } from "@/server/services/settings";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Réglages" };
export const instant = false;

export default async function SettingsPage() {
  await requireAdminPage();
  const s = await getSettings();
  const integrations = integrationStatus();

  return (
    <>
      <PageTitle title="Réglages" lead="Les changements sont visibles sur le site dès l'enregistrement. Chaque modification est notée dans le journal." />
      <SettingsForm
        initial={{
          eventTitle: s.eventTitle,
          theme: s.theme,
          dates: s.dates,
          hours: s.hours,
          venue: s.venue,
          whatsappChannelUrl: s.whatsappChannelUrl,
          galaWhatsappNumber: s.galaWhatsappNumber,
          maxParticipants: String(s.maxParticipants),
          voteOpen: s.voteOpen,
          voteMode: s.voteMode,
          reviewsOpen: s.reviewsOpen,
        }}
        integrations={integrations}
      />
    </>
  );
}
