import React from 'react';
import { Megaphone, Calendar, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ChildAttendanceCard from '@/components/ChildAttendanceCard';
import CoachInfoCard from '@/components/CoachInfoCard';
import PaymentCard from '@/components/PaymentCard';
import { getActiveParentStudent, getAttendanceForStudent, getDemoPaymentLogs, getSharedActivities, isPaymentLogForStudent, clearActiveParentStudent, localDateStamp } from '@/lib/demo-store';

const daysAgo = (days: number) => localDateStamp(new Date(Date.now() - days * 24 * 60 * 60 * 1000));

const fallbackAttendance = [
  {
    id: '1',
    date: daysAgo(1),
    status: 'present' as const,
    sport: 'Football',
    coach: 'Mike Wilson'
  },
  {
    id: '2',
    date: daysAgo(2),
    status: 'present' as const,
    sport: 'Swimming',
    coach: 'Sarah Davis'
  },
  {
    id: '3',
    date: daysAgo(3),
    status: 'late' as const,
    sport: 'Basketball',
    coach: 'John Smith'
  },
  {
    id: '4',
    date: daysAgo(4),
    status: 'absent' as const,
    sport: 'Tennis',
    coach: 'Emma Brown'
  },
  {
    id: '5',
    date: daysAgo(5),
    status: 'present' as const,
    sport: 'Football',
    coach: 'Mike Wilson'
  }
];

const ParentDashboard = () => {
  const navigate = useNavigate();
  const [, setPaymentVersion] = React.useState(0);
  const registeredStudent = getActiveParentStudent();
  const storedAttendance = registeredStudent ? getAttendanceForStudent(registeredStudent) : [];
  const attendanceRecords = storedAttendance.length > 0
    ? storedAttendance.map(record => ({
        id: record.id,
        date: record.date,
        status: record.status,
        sport: record.sport,
        coach: record.coach
      }))
    : registeredStudent ? [] : fallbackAttendance;

  const childName = registeredStudent?.name || 'Alex Johnson';
  const rollNumber = registeredStudent?.rollNumber || 'S012';
  const demoPayments = getDemoPaymentLogs();
  const childPayment = registeredStudent
    ? demoPayments.find(log => isPaymentLogForStudent(log, registeredStudent))
    : demoPayments.find(log => log.studentName === childName);
  const feeFromPlan = registeredStudent?.feePlan.includes('$200') ? 200 : registeredStudent?.feePlan.includes('$150') ? 150 : registeredStudent ? 40 : 150;
  const paymentAmount = childPayment ? Number(childPayment.amount.replace(/[^0-9.]/g, '')) || feeFromPlan : feeFromPlan;
  const pendingFees = childPayment?.status === 'paid' ? 0 : paymentAmount;
  const presentCount = attendanceRecords.filter(record => record.status === 'present').length;
  const attendanceRate = attendanceRecords.length ? Math.round((presentCount / attendanceRecords.length) * 100) : null;
  const sharedActivities = getSharedActivities().slice(0, 3);

  // The coach card derives from the child's REAL records — never a hardcoded
  // identity. Until 2026-12-24 every parent saw the same fabricated "Coach
  // Mike Wilson" with an invented phone number and email regardless of their
  // child's actual coach, contradicting the per-record coach names the app
  // itself stores; on a child-data surface a fabricated staff identity with
  // contact details is the worst kind of decorative data. The data model
  // carries coach names on attendance/activity records but no staff contact
  // details or bios — so the card shows the real coach identity and honestly
  // nothing more.
  const recordedCoaches = [
    ...attendanceRecords.map(record => record.coach),
    ...sharedActivities.map(activity => activity.coach || activity.postedBy),
  ].filter((name): name is string => typeof name === 'string' && name.trim().length > 0);
  const coachName = recordedCoaches.length > 0 ? recordedCoaches[0] : null;

  const coachInfo = {
    id: '1',
    name: coachName,
    sports: [] as string[],
    experience: null as string | null,
    phone: null as string | null,
    email: null as string | null,
    schedule: null as string | null
  };

  return (
    <div className="nss-ops min-h-screen">
      <main id="main-content" tabIndex={-1} className="container mx-auto px-4 py-6 max-w-6xl">
        {/* Header */}
        <div className="mb-6 rounded-xl border border-border bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="nss-kicker">Parent view</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">{childName}’s school snapshot</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-gray-600">Attendance, fees, coach details and training updates are collected here so you can check the important things quickly.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 md:min-w-64">
              <div className="rounded-lg bg-blue-50 px-4 py-3 text-center">
                <div className="text-2xl font-semibold text-blue-700">{attendanceRate === null ? '—' : `${attendanceRate}%`}</div>
                <div className="mt-1 text-xs font-medium text-blue-800">Attendance rate</div>
              </div>
              <button
                onClick={() => { clearActiveParentStudent(); navigate('/'); }}
                className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
              <div className={`rounded-lg px-4 py-3 text-center ${pendingFees ? 'bg-amber-50' : 'bg-emerald-50'}`}>
                <div className={`text-2xl font-semibold ${pendingFees ? 'text-amber-700' : 'text-emerald-700'}`}>{pendingFees ? `$${pendingFees}` : 'Paid'}</div>
                <div className={`mt-1 text-xs font-medium ${pendingFees ? 'text-amber-800' : 'text-emerald-800'}`}>Fee status</div>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column */}
          <div className="space-y-6">
            <ChildAttendanceCard
              childName={childName}
              rollNumber={rollNumber}
              attendanceRecords={attendanceRecords}
            />

            <PaymentCard
              childName={childName}
              studentId={registeredStudent?.id}
              pendingFees={pendingFees}
              onPaymentRecorded={() => setPaymentVersion(version => version + 1)}
            />
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <CoachInfoCard
              coachInfo={coachInfo}
              childName={childName}
            />


            <div className="bg-card shadow-sm border border-border rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4">
                <Megaphone className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-bold text-foreground">Coach Updates</h3>
              </div>
              {sharedActivities.length === 0 ? (
                <p className="text-sm text-muted-foreground">No shared activities yet. Coach updates will appear here after they are posted.</p>
              ) : (
                <div className="space-y-3">
                  {sharedActivities.map(activity => (
                    <div key={activity.id} className="rounded-lg bg-secondary p-3 border border-border">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-semibold text-sm text-foreground">{activity.title}</h4>
                          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{activity.description}</p>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                          <Calendar className="h-3 w-3" />
                          {activity.date}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground mt-2">{activity.batch} · {activity.photos.length} photo{activity.photos.length === 1 ? '' : 's'}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ParentDashboard;
