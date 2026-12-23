
import { escapeCsvCell } from '../utils/csv';
import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { TrendingUp, TrendingDown, Users, DollarSign, Activity, Calendar, Download, ArrowLeft, Clock, MapPin, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getDemoAttendanceRecords } from '@/lib/demo-store';

// Analytics are DERIVED from the same merged dataset the admin dashboard
// shows (demo seed + real registrations/payments/attendance in the demo
// store). Nothing here is fabricated: a number on this page must be
// computable from the underlying records, and series that the data cannot
// support collapse honestly instead of showing invented history.

interface AnalyticsStudent {
  id: number | string;
  name: string;
  sport: string;
  paymentStatus?: string;
  group?: string;
  createdAt?: string;
}
interface AnalyticsPaymentLog {
  id: number | string;
  studentName: string;
  studentId?: string;
  rollNumber?: string;
  amount: string;
  status: string;
  date: string;
  method?: string;
}

const SPORT_COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

export const parseAmount = (amount: string): number => {
  const n = parseFloat(String(amount).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

const monthLabel = (d: Date) => d.toLocaleString('en-US', { month: 'short' });

export function deriveRevenueSeries(paidLogs: AnalyticsPaymentLog[]) {
  // Group paid revenue by month across the span the records actually cover.
  // No invented back-history: the series starts at the earliest real payment.
  const byMonth = new Map<string, { sortKey: number; revenue: number }>();
  for (const log of paidLogs) {
    const d = new Date(log.date);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const cur = byMonth.get(key) || { sortKey: d.getFullYear() * 100 + d.getMonth(), revenue: 0 };
    cur.revenue += parseAmount(log.amount);
    byMonth.set(key, cur);
  }
  return [...byMonth.entries()]
    .sort((a, b) => a[1].sortKey - b[1].sortKey)
    .map(([key, v]) => {
      const [y, m] = key.split('-').map(Number);
      return { month: monthLabel(new Date(y, m - 1, 1)), revenue: Math.round(v.revenue) };
    });
}

export function deriveSportDistribution(students: AnalyticsStudent[], paidLogs: AnalyticsPaymentLog[]) {
  const revenueByStudent = new Map<string, number>();
  const paymentKey = (log: AnalyticsPaymentLog) => log.studentId ? `student:${log.studentId}` : `name:${log.studentName}`;
  for (const log of paidLogs) {
    const key = paymentKey(log);
    revenueByStudent.set(key, (revenueByStudent.get(key) || 0) + parseAmount(log.amount));
  }
  const bySport = new Map<string, { students: number; revenue: number }>();
  for (const s of students) {
    const key = typeof s.id === 'string' && s.id.startsWith('stu-') ? `student:${s.id}` : `name:${s.name}`;
    const cur = bySport.get(s.sport) || { students: 0, revenue: 0 };
    cur.students += 1;
    cur.revenue += revenueByStudent.get(key) ?? revenueByStudent.get(`name:${s.name}`) ?? 0;
    bySport.set(s.sport, cur);
  }
  return [...bySport.entries()].map(([sport, v], i) => ({
    sport,
    students: v.students,
    revenue: Math.round(v.revenue),
    color: SPORT_COLORS[i % SPORT_COLORS.length]
  }));
}

export function derivePaymentTrends(paymentLogs: AnalyticsPaymentLog[]) {
  const byMonth = new Map<string, { sortKey: number; paid: number; notPaid: number; upcoming: number }>();
  for (const log of paymentLogs) {
    const d = new Date(log.date);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const cur = byMonth.get(key) || { sortKey: d.getFullYear() * 100 + d.getMonth(), paid: 0, notPaid: 0, upcoming: 0 };
    if (log.status === 'paid') cur.paid += 1;
    else if (log.status === 'not_paid') cur.notPaid += 1;
    else cur.upcoming += 1;
    byMonth.set(key, cur);
  }
  return [...byMonth.entries()]
    .sort((a, b) => a[1].sortKey - b[1].sortKey)
    .map(([key, v]) => {
      const [y, m] = key.split('-').map(Number);
      const total = v.paid + v.notPaid + v.upcoming;
      const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
      return { month: monthLabel(new Date(y, m - 1, 1)), successful: pct(v.paid), not_paid: pct(v.notPaid), pending: pct(v.upcoming) };
    });
}

interface AttendanceRow {
  id: string;
  studentName: string;
  studentId?: string;
  rollNumber?: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  sport: string;
  batch: string;
  coach?: string;
}

export function deriveDailyAttendance(records: AttendanceRow[]) {
  const byDate = new Map<string, { present: number; absent: number; late: number }>();
  for (const r of records) {
    const cur = byDate.get(r.date) || { present: 0, absent: 0, late: 0 };
    cur[r.status] += 1;
    byDate.set(r.date, cur);
  }
  return [...byDate.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, v]) => ({ date, ...v }));
}

export function deriveStudentAttendanceDetails(records: AttendanceRow[]) {
  const byStudent = new Map<string, { name: string; sport: string; present: number; absent: number; late: number }>();
  const attendanceKey = (row: AttendanceRow) => row.studentId
    ? `student:${row.studentId}`
    : row.rollNumber
      ? `roll:${row.rollNumber}`
      : `name:${row.studentName}`;
  for (const r of records) {
    const key = attendanceKey(r);
    const cur = byStudent.get(key) || { name: r.studentName, sport: r.sport, present: 0, absent: 0, late: 0 };
    cur[r.status] += 1;
    byStudent.set(key, cur);
  }
  return [...byStudent.values()].map(v => {
    const total = v.present + v.absent + v.late;
    return { ...v, attendanceRate: total ? Math.round((v.present / total) * 100) : 0 };
  });
}

export function deriveCoachDetails(records: AttendanceRow[]) {
  // Coaches surface only through real submissions — no invented ratings.
  const byCoach = new Map<string, { sport: string; sessions: Set<string>; present: number; absent: number; late: number }>();
  for (const r of records) {
    const coach = r.coach || 'Unassigned';
    const cur = byCoach.get(coach) || { sport: r.sport, sessions: new Set<string>(), present: 0, absent: 0, late: 0 };
    cur.sessions.add(r.date);
    cur[r.status] += 1;
    byCoach.set(coach, cur);
  }
  return [...byCoach.entries()].map(([name, v]) => {
    const total = v.present + v.absent + v.late;
    return {
      name,
      sport: v.sport,
      present: v.present,
      absent: v.absent,
      late: v.late,
      sessionsSubmitted: v.sessions.size,
      attendanceRate: total ? Math.round((v.present / total) * 100) : 0
    };
  });
}


const chartConfig = {
  revenue: { label: 'Revenue', color: '#ef4444' },
  students: { label: 'Students', color: '#3b82f6' },
  coaches: { label: 'Coaches', color: '#10b981' },
  present: { label: 'Present', color: '#10b981' },
  absent: { label: 'Absent', color: '#ef4444' },
  late: { label: 'Late', color: '#f59e0b' },
  successful: { label: 'Successful', color: '#10b981' },
  not_paid: { label: 'Not Paid', color: '#ef4444' },
  pending: { label: 'Pending', color: '#f59e0b' }
};

export function deriveEnrollmentSeries(students: Array<{ createdAt?: string }>) {
  const dated = students.filter(s => s.createdAt && !Number.isNaN(new Date(s.createdAt).getTime()));
  const byMonth = new Map<string, { sortKey: number; count: number }>();
  for (const s of dated) {
    const d = new Date(s.createdAt as string);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const cur = byMonth.get(key) || { sortKey: d.getFullYear() * 100 + d.getMonth(), count: 0 };
    cur.count += 1;
    byMonth.set(key, cur);
  }
  let cumulative = 0;
  return [...byMonth.entries()]
    .sort((a, b) => a[1].sortKey - b[1].sortKey)
    .map(([key, v]) => {
      cumulative += v.count;
      const [y, m] = key.split('-').map(Number);
      return { month: monthLabel(new Date(y, m - 1, 1)), students: cumulative };
    });
}

interface AdminAnalyticsProps {
  onBack: () => void;
  students: AnalyticsStudent[];
  paymentLogs: AnalyticsPaymentLog[];
}

const AdminAnalytics = ({ onBack, students = [], paymentLogs = [] }: AdminAnalyticsProps) => {
  const [attendanceView, setAttendanceView] = React.useState<'student' | 'coach'>('student');

  // Every number on this page derives from the same records the rest of the
  // admin sees. Attendance analytics read the real submission ledger only —
  // seeded demo rows would fabricate rates the school never observed.
  const attendanceRecords = React.useMemo(() => getDemoAttendanceRecords() as AttendanceRow[], []);
  const paidLogs = React.useMemo(() => paymentLogs.filter(l => l.status === 'paid'), [paymentLogs]);

  const revenueData = React.useMemo(() => deriveRevenueSeries(paidLogs), [paidLogs]);
  const sportDistribution = React.useMemo(() => deriveSportDistribution(students, paidLogs), [students, paidLogs]);
  const paymentTrends = React.useMemo(() => derivePaymentTrends(paymentLogs), [paymentLogs]);
  const attendanceData = React.useMemo(() => deriveDailyAttendance(attendanceRecords), [attendanceRecords]);
  const studentAttendanceDetails = React.useMemo(() => deriveStudentAttendanceDetails(attendanceRecords), [attendanceRecords]);
  const coachDetails = React.useMemo(() => deriveCoachDetails(attendanceRecords), [attendanceRecords]);
  const enrollmentData = React.useMemo(() => deriveEnrollmentSeries(students), [students]);

  const totalRevenue = Math.round(paidLogs.reduce((sum, l) => sum + parseAmount(l.amount), 0));
  const totalStudents = students.length;
  const revenueGrowth = revenueData.length >= 2 && revenueData[0].revenue > 0
    ? ((revenueData[revenueData.length - 1].revenue - revenueData[0].revenue) / revenueData[0].revenue * 100).toFixed(1)
    : null;
  const totalPresentMarks = attendanceRecords.filter(r => r.status === 'present').length;
  const avgAttendance = attendanceRecords.length
    ? (totalPresentMarks / attendanceRecords.length * 100).toFixed(1)
    : null;
  const paymentSuccessPct = paymentLogs.length
    ? Math.round((paymentLogs.filter(l => l.status === 'paid').length / paymentLogs.length) * 100)
    : 0;

  const exportAnalyticsCsv = () => {
    // Every cell passes the sanitizing escaper — user-entered names/labels are
    // CSV-injection vectors when the export is opened in a spreadsheet app.
    const row = (...cells: (string | number)[]) => cells.map(escapeCsvCell).join(',');
    const lines = [
      'Section,Name/Month,Metric,Value',
      row('Summary', 'Total Revenue', 'USD', String(totalRevenue)),
      row('Summary', 'Active Students', 'count', String(totalStudents)),
      ...revenueData.map(r => row('Revenue', r.month, 'Revenue', r.revenue)),
      ...sportDistribution.map(r => row('Sports', r.sport, 'Students', r.students)),
      ...sportDistribution.map(r => row('Sports', r.sport, 'Revenue', r.revenue)),
      ...paymentTrends.map(r => row('Payments', r.month, 'Successful %', r.successful)),
      ...coachDetails.map(r => row('Coach Attendance', r.name, 'Sessions Submitted', r.sessionsSubmitted)),
      ...coachDetails.map(r => row('Coach Attendance', r.name, 'Present Rate %', r.attendanceRate))
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nss-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main id="main-content" tabIndex={-1} className="nss-ops min-h-screen">
      <div className="container mx-auto px-3 py-4 max-w-7xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center space-x-3 min-w-0">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onBack}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </Button>
            <div className="min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 truncate">Analytics Dashboard</h1>
              <p className="text-sm text-gray-600 mt-1">Comprehensive insights and performance metrics</p>
            </div>
          </div>
          <Button size="sm" onClick={exportAnalyticsCsv} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
              <div className="flex items-center text-xs text-green-600">
                <TrendingUp className="h-3 w-3 mr-1" />
                {revenueGrowth !== null ? `+${revenueGrowth}% from first recorded month` : 'first recorded month'}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Students</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalStudents}</div>
              <div className="flex items-center text-xs text-green-600">
                <TrendingUp className="h-3 w-3 mr-1" />
                {students.length === 0 ? 'no students registered' : `${students.length} registered total`}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{avgAttendance !== null ? `${avgAttendance}%` : '—'}</div>
              <div className="flex items-center text-xs text-green-600">
                <TrendingUp className="h-3 w-3 mr-1" />
                {attendanceRecords.length === 0 ? 'no attendance records yet' : `${attendanceRecords.length} records in ledger`}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Payment Success</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{paymentSuccessPct}%</div>
              <div className="flex items-center text-xs text-green-600">
                <TrendingUp className="h-3 w-3 mr-1" />
                of {paymentLogs.length} payment records
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Analytics Tabs */}
        <Tabs defaultValue="revenue" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5">
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="students">Students</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
          </TabsList>

          {/* Revenue Analytics */}
          <TabsContent value="revenue" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 [&>*]:min-w-0">
              <Card>
                <CardHeader>
                  <CardTitle>Revenue Trend</CardTitle>
                  <CardDescription>Monthly revenue growth over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Area 
                          type="monotone" 
                          dataKey="revenue" 
                          stroke="#ef4444" 
                          fill="#ef4444" 
                          fillOpacity={0.3}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Revenue by Sport</CardTitle>
                  <CardDescription>Revenue distribution across different sports</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={sportDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={120}
                          paddingAngle={5}
                          dataKey="revenue"
                          label={(entry: unknown) => {
                            const item = entry as { sport: string; revenue: number };
                            return `${item.sport}: $${item.revenue}`;
                          }}
                        >
                          {sportDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <ChartTooltip content={<ChartTooltipContent />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Student Analytics */}
          <TabsContent value="students" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 [&>*]:min-w-0">
              <Card>
                <CardHeader>
                  <CardTitle>Student Growth</CardTitle>
                  <CardDescription>Student enrollment over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={enrollmentData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Line 
                          type="monotone" 
                          dataKey="students" 
                          stroke="#3b82f6" 
                          strokeWidth={3}
                          dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Students by Sport</CardTitle>
                  <CardDescription>Distribution of students across sports</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sportDistribution}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="sport" />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="students" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Attendance Analytics */}
          <TabsContent value="attendance" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 [&>*]:min-w-0">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Attendance Trends</CardTitle>
                      <CardDescription>
                        Daily attendance patterns from real coach submissions
                      </CardDescription>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-2">
                        <Users className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium">Students</span>
                        <Switch
                          checked={attendanceView === 'coach'}
                          onCheckedChange={(checked) => setAttendanceView(checked ? 'coach' : 'student')}
                        />
                        <span className="text-sm font-medium">Coaches</span>
                        <User className="h-4 w-4 text-green-600" />
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={attendanceData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <ChartTooltip content={<ChartTooltipContent />} />
                        <Area 
                          type="monotone" 
                          dataKey="present" 
                          stackId="1"
                          stroke="#10b981" 
                          fill="#10b981" 
                        />
                        <Area 
                          type="monotone" 
                          dataKey="late" 
                          stackId="1"
                          stroke="#f59e0b" 
                          fill="#f59e0b" 
                        />
                        <Area 
                          type="monotone" 
                          dataKey="absent" 
                          stackId="1"
                          stroke="#ef4444" 
                          fill="#ef4444" 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>
                    {attendanceView === 'student' ? 'Student' : 'Coach'} Attendance Summary
                  </CardTitle>
                  <CardDescription>
                    Individual attendance records and rates (showing {Math.min(10, attendanceView === 'student' ? studentAttendanceDetails.length : coachDetails.length)} of {attendanceView === 'student' ? studentAttendanceDetails.length : coachDetails.length})
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 max-h-[300px] overflow-y-auto">
                    {(attendanceView === 'student' ? studentAttendanceDetails : coachDetails).slice(0, 10).map((person, index) => (
                      <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="space-y-1">
                          <h3 className="font-semibold text-sm">{person.name}</h3>
                          <div className="flex items-center space-x-2">
                            <Badge variant="outline" className="text-xs">
                              {person.sport}
                            </Badge>
                            {attendanceView === 'coach' && 'sessionsSubmitted' in person && (
                              <div className="flex items-center space-x-1 text-xs text-gray-500">
                                <Clock className="h-3 w-3" />
                                <span>{(person as { sessionsSubmitted: number }).sessionsSubmitted} sessions</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right space-y-1">
                          <div className="flex items-center space-x-3 text-xs">
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span>{person.present}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                              <span>{person.late}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                              <span>{person.absent}</span>
                            </div>
                          </div>
                          <div className="text-sm font-medium">
                            {person.attendanceRate}% attendance
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Payments Analytics */}
          <TabsContent value="payments" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Payment Trends</CardTitle>
                <CardDescription>Payment success and outstanding payments over time</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={paymentTrends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area 
                        type="monotone" 
                        dataKey="successful" 
                        stackId="1"
                        stroke="#10b981" 
                        fill="#10b981" 
                      />
                      <Area 
                        type="monotone" 
                        dataKey="pending" 
                        stackId="1"
                        stroke="#f59e0b" 
                        fill="#f59e0b" 
                      />
                      <Area 
                        type="monotone" 
                        dataKey="not_paid" 
                        stackId="1"
                        stroke="#ef4444" 
                        fill="#ef4444" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Performance Analytics */}
          <TabsContent value="performance" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Coach Performance</CardTitle>
                    <CardDescription>Coach effectiveness metrics and student assignments</CardDescription>
                  </div>
                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">Demo analytics snapshot</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-[400px] overflow-y-auto">
                  <div className="text-sm text-gray-600 mb-4">
                    {coachDetails.length === 0
                      ? 'No coach attendance submissions yet — this panel fills in as coaches submit attendance.'
                      : `Showing ${Math.min(10, coachDetails.length)} of ${coachDetails.length} coaches`}
                  </div>
                  {coachDetails.slice(0, 10).map((coach, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <h3 className="font-semibold">{coach.name}</h3>
                        <div className="flex items-center space-x-2 mt-1">
                          <p className="text-sm text-gray-600">{coach.sessionsSubmitted} sessions submitted</p>
                          <Badge variant="outline" className="text-xs">{coach.sport}</Badge>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                          <div className="text-center">
                            <div className="text-sm font-medium">{coach.attendanceRate}%</div>
                            <div className="text-xs text-gray-500">Present rate</div>
                          </div>
                          <Badge variant={coach.attendanceRate > 90 ? "default" : "secondary"}>
                            {coach.attendanceRate > 90 ? "Excellent" : "Good"}
                          </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
};

export default AdminAnalytics;
