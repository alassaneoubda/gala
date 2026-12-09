"use client";

import { ErrorState } from "@/components/ui/error-state";

export default function SiteError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="bg-ivory pt-24">
      <ErrorState retry={retry} />
    </div>
  );
}
