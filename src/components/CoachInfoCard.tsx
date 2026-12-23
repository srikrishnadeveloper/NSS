import React from 'react';
import { User } from 'lucide-react';

interface CoachInfo {
  id: string;
  name: string | null;
  sports: string[];
  experience: string | null;
  phone: string | null;
  email: string | null;
  schedule: string | null;
}

interface CoachInfoCardProps {
  coachInfo: CoachInfo;
  childName: string;
}

// This card renders only real recorded data. It previously rendered a fully
// fabricated staff identity — invented experience, phone number, email and
// schedule for a hardcoded "Coach Mike Wilson" — to every parent regardless
// of their child's actual coach (verified 2026-12-24). On a child-data
// surface a fabricated human identity with fabricated contact channels is
// the worst kind of decorative data: parents could dial a number belonging
// to a stranger believing they were reaching their child's coach. The data
// model carries coach names on attendance/activity records and nothing more,
// so the card shows exactly that — and says so.
const CoachInfoCard = ({ coachInfo, childName }: CoachInfoCardProps) => {
  return (
    <div className="bg-card shadow-sm border border-border rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <User className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-lg font-bold text-foreground">Current Coach</h2>
            <p className="text-sm text-muted-foreground">Training {childName}</p>
          </div>
        </div>
      </div>

      <div className="px-5 py-5 space-y-3">
        {coachInfo.name ? (
          <>
            <h3 className="text-xl font-bold text-foreground">{coachInfo.name}</h3>
            <p className="text-sm text-muted-foreground">
              Recorded as {childName}'s coach in recent attendance or activity records.
            </p>
            <p className="text-sm text-muted-foreground">
              Contact details and coach bios are not part of this browser-demo data — the school office is the reliable channel for reaching coaching staff.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            No coach has been recorded for {childName} yet — the coach's name appears here once attendance or activities are submitted.
          </p>
        )}
      </div>
    </div>
  );
};

export default CoachInfoCard;
