import type { Metadata } from "next";
import { PageTitle, Panel } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/services/admin-auth";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Mon compte" };
export const instant = false;

export default async function AccountPage() {
  const admin = await requireAdminPage();
  return (
    <>
      <PageTitle title="Mon compte" lead={<>Connecté en tant que <strong className="font-semibold">{admin.username}</strong>. La session dure 12 heures.</>} />
      <Panel title="Changer le mot de passe" className="max-w-[560px]">
        <PasswordForm />
      </Panel>
    </>
  );
}
