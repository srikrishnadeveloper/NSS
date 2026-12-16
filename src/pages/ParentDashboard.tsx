import React from 'react';
import { Users, Megaphone, Calendar } from 'lucide-react';
import ChildAttendanceCard from '@/components/ChildAttendanceCard';
import CoachInfoCard from '@/components/CoachInfoCard';
import PaymentCard from '@/components/PaymentCard';
import { getActiveParentStudent, getAttendanceForStudent, getSharedActivities } from '@/lib/demo-store';

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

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
  const registeredStudent = getActiveParentStudent();
  const storedAttendance = registeredStudent ? getAttendanceForStudent(registeredStudent.name) : [];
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
  const pendingFees = registeredStudent?.feePlan.includes('$200') ? 200 : registeredStudent?.feePlan.includes('$150') ? 150 : registeredStudent ? 40 : 150;
  const presentCount = attendanceRecords.filter(record => record.status === 'present').length;
  const attendanceRate = attendanceRecords.length ? Math.round((presentCount / attendanceRecords.length) * 100) : 0;
  const activeSports = new Set(attendanceRecords.map(record => record.sport)).size || (registeredStudent ? 1 : 3);
  const sharedActivities = getSharedActivities().slice(0, 3);

  const coachInfo = {
    id: '1',
    name: 'Coach Mike Wilson',
    sports: ['Football', 'Athletics', 'Soccer'],
    experience: '8 years',
    phone: '+1-234-567-8900',
    email: 'mike.wilson@sportsschool.edu',
    schedule: 'Monday to Friday, 3:00 PM - 6:00 PM'
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Users className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold text-gray-900">Parent Dashboard</h1>
          </div>
          <p className="text-gray-600">Welcome back! Here's your child's progress and school information</p>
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
              pendingFees={pendingFees}
            />
          </div>
          
          {/* Right Column */}
          <div className="space-y-6">
            <CoachInfoCard 
              coachInfo={coachInfo}
              childName={childName}
            />
            
            {/* Quick Stats */}
            <div className="bg-card shadow-sm border border-border rounded-lg p-5">
              <h3 className="text-lg font-bold text-foreground mb-4">Quick Stats</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-secondary rounded-lg">
                  <div className="text-2xl font-bold text-primary">{attendanceRate}%</div>
                  <div className="text-sm text-muted-foreground">Attendance Rate</div>
                </div>
                <div className="text-center p-3 bg-secondary rounded-lg">
                  <div className="text-2xl font-bold text-primary">{activeSports}</div>
                  <div className="text-sm text-muted-foreground">Active Sports</div>
                </div>
              </div>
            </div>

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
      </div>
    </div>
  );
};

export default ParentDashboard;
