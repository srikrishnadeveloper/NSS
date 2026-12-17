import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle2, MapPin } from 'lucide-react';

type LocationState = 'not-requested' | 'confirmed' | 'unavailable';

const CoachAttendanceCard = () => {
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [checkInTime, setCheckInTime] = useState<Date | null>(null);
  const [locationState, setLocationState] = useState<LocationState>('not-requested');
  const { toast } = useToast();

  const handleCheckIn = () => {
    const timestamp = new Date();

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        () => setLocationState('confirmed'),
        () => setLocationState('unavailable'),
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 }
      );
    } else {
      setLocationState('unavailable');
    }

    setIsCheckedIn(true);
    setCheckInTime(timestamp);

    toast({
      title: 'Checked in',
      description: 'Training session started.',
    });
  };

  const handleCheckOut = () => {
    const checkOutTime = new Date();
    const duration = checkInTime
      ? Math.round((checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60))
      : 0;

    setIsCheckedIn(false);
    setCheckInTime(null);
    setLocationState('not-requested');

    toast({
      title: 'Checked out',
      description: `Session duration: ${duration} minutes`,
    });
  };

  return (
    <div className="w-full space-y-2">
      {isCheckedIn ? (
        <Button
          onClick={handleCheckOut}
          className="h-12 w-full rounded-lg bg-primary font-medium text-primary-foreground hover:bg-primary/90"
        >
          Check out
        </Button>
      ) : (
        <Button
          onClick={handleCheckIn}
          className="h-12 w-full rounded-lg bg-primary font-medium text-primary-foreground hover:bg-primary/90"
        >
          Check in
        </Button>
      )}

      {isCheckedIn && (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-xs text-muted-foreground" aria-live="polite">
          {locationState === 'confirmed' ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <MapPin className="h-3.5 w-3.5 text-blue-600" />
          )}
          <span>
            {locationState === 'confirmed'
              ? 'Location confirmed without storing precise coordinates in this demo.'
              : locationState === 'unavailable'
                ? 'Checked in without location confirmation.'
                : 'Confirming location…'}
          </span>
        </div>
      )}
    </div>
  );
};

export default CoachAttendanceCard;
