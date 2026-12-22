
import React from 'react';
import CoachAttendanceCard from '@/components/CoachAttendanceCard';
import StudentAttendanceManager from '@/components/StudentAttendanceManager';
import ActivityUpdateCard from '@/components/ActivityUpdateCard';
import { Clock3, MapPin, Radio, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CoachDashboard = () => {
  const navigate = useNavigate();
  return (
    <div className="nss-ops min-h-screen">
      {/* Mobile App Header */}
      <header className="sticky top-0 z-50 bg-white shadow-sm border-b border-gray-200 px-4 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Coach Portal</h1>
          </div>
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="px-4 py-6 max-w-md lg:max-w-6xl mx-auto">
        {/* Main Content Stack */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.78fr_1.05fr_1fr] lg:items-start">
          {/* Coach Attendance - Simplified */}
          <div className="w-full space-y-4">
            <CoachAttendanceCard />
            <div className="bg-card shadow-sm border border-border rounded-lg p-5">
              <p className="nss-kicker">Today’s session</p>
              <h2 className="mt-2 text-xl font-bold text-foreground">Morning training checklist</h2>
              <div className="mt-5 space-y-4 text-sm">
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Clock3 className="h-4 w-4 text-blue-600" />
                  <span>06:45–08:30 · attendance closes after warmup</span>
                </div>
                <div className="flex items-center gap-3 text-muted-foreground">
                  <MapPin className="h-4 w-4 text-red-600" />
                  <span>Main turf check-in with optional location confirmation</span>
                </div>
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Radio className="h-4 w-4 text-emerald-600" />
                  <span>Submitted attendance appears in the parent dashboard</span>
                </div>
              </div>
            </div>
          </div>

          {/* Student Management */}
          <div className="w-full">
            <StudentAttendanceManager />
          </div>

          {/* Activity Updates */}
          <div className="w-full">
            <ActivityUpdateCard />
          </div>
        </div>

        {/* Bottom Spacing for Mobile Navigation */}
        <div className="h-24"></div>
      </main>
    </div>
  );
};

export default CoachDashboard;
