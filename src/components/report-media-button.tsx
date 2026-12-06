"use client";

import { CommunityReportButton } from "@/components/community-report-button";

export function ReportMediaButton({
  mediaId,
  signedIn,
}: {
  mediaId: string;
  signedIn: boolean;
}) {
  return (
    <CommunityReportButton
      targetType="media"
      targetId={mediaId}
      signedIn={signedIn}
    />
  );
}
