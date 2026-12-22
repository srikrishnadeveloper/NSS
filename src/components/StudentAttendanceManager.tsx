import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Filter, Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { getRegisteredStudents, getDemoAttendanceRecords, saveAttendanceSubmission } from '@/lib/demo-store';

interface Student {
  id: string;
  name: string;
  rollNumber: string;
  batch: string;
  sport?: string;
  status: 'present' | 'absent' | 'late';
}

const statusOptions = [
  { id: 'present', label: 'Present' },
  { id: 'late', label: 'Late' },
  { id: 'absent', label: 'Absent' },
] as const;

// Re-opening the form must show today's existing submission, not flat defaults:
// a coach correcting a mistake otherwise sees every row back at 'present' while
// parents already see the real statuses (surfaced by the browser verification lane).
function withSubmittedStatuses<T extends { id: string; rollNumber: string; status: Student['status'] }>(roster: T[]): T[] {
  const today = new Date().toISOString().slice(0, 10);
  const submitted = getDemoAttendanceRecords().filter((record) => record.date === today);
  if (!submitted.length) return roster;
  return roster.map((student) => {
    const record = submitted.find((r) => (r.studentId && r.studentId === student.id) || (!r.studentId && r.rollNumber === student.rollNumber));
    return record ? { ...student, status: record.status } : student;
  });
}

const StudentAttendanceManager = () => {
  const [selectedBatch, setSelectedBatch] = useState<string>('all');
  const { toast } = useToast();

  const [students, setStudents] = useState<Student[]>(() => withSubmittedStatuses([
    ...getRegisteredStudents().map(student => ({
      id: student.id,
      name: student.name,
      rollNumber: student.rollNumber,
      batch: student.batch,
      sport: student.sport,
      status: 'present' as const
    })),
    {
      id: '1',
      name: 'John Smith',
      rollNumber: 'S001',
      batch: 'Morning Batch A',
      status: 'present'
    }, {
      id: '2',
      name: 'Emma Johnson',
      rollNumber: 'S002',
      batch: 'Morning Batch A',
      status: 'absent'
    }, {
      id: '3',
      name: 'Michael Brown',
      rollNumber: 'S003',
      batch: 'Morning Batch A',
      status: 'late'
    }, {
      id: '4',
      name: 'Sarah Davis',
      rollNumber: 'S004',
      batch: 'Evening Batch B',
      status: 'present'
    }, {
      id: '5',
      name: 'David Wilson',
      rollNumber: 'S005',
      batch: 'Evening Batch B',
      status: 'present'
    }])
  );

  const batches = ['Morning Batch A', 'Evening Batch B', 'Weekend Batch C'];
  const filteredStudents = selectedBatch === 'all' ? students : students.filter(student => student.batch === selectedBatch);
  const presentCount = filteredStudents.filter(student => student.status === 'present').length;
  const lateCount = filteredStudents.filter(student => student.status === 'late').length;
  const absentCount = filteredStudents.filter(student => student.status === 'absent').length;

  const updateStudentStatus = (studentId: string, status: Student['status']) => {
    setStudents(previous => previous.map(student => (
      student.id === studentId ? { ...student, status } : student
    )));
  };

  const handleSubmitAttendance = () => {
    const attendanceDetails = filteredStudents.map(student => ({
      studentName: student.name,
      studentId: student.id,
      rollNumber: student.rollNumber,
      batch: student.batch,
      sport: student.sport ?? 'Multi-sport',
      status: student.status
    }));

    saveAttendanceSubmission(attendanceDetails);
    toast({
      title: 'Attendance submitted',
      description: `${presentCount} present · ${lateCount} late · ${absentCount} absent saved for parents`
    });
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="border-b border-border px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-lg font-bold text-foreground">Student attendance</h3>
            <p className="mt-1 text-sm text-muted-foreground">Mark each learner, then submit once for parents.</p>
          </div>
          <div className="rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-muted-foreground">
            {presentCount} present · {lateCount} late · {absentCount} absent
          </div>
        </div>
      </div>

      <div className="space-y-5 px-5 py-5">
        <div className="rounded-lg bg-secondary p-3">
          <div className="flex items-center gap-3">
            <Filter className="h-5 w-5 flex-none text-muted-foreground" />
            <Select value={selectedBatch} onValueChange={setSelectedBatch}>
              <SelectTrigger className="h-11 flex-1 rounded-lg border-border bg-card" aria-label="Filter by batch">
                <SelectValue placeholder="Filter by batch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All batches</SelectItem>
                {batches.map(batch => (
                  <SelectItem key={batch} value={batch}>
                    {batch}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-3">
          {filteredStudents.map(student => (
            <div key={student.id} className="rounded-lg border border-border bg-secondary p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-base font-bold text-foreground">{student.name}</div>
                  <div className="mt-0.5 truncate text-sm font-medium text-muted-foreground">{student.rollNumber} · {student.batch}</div>
                </div>

                <div className="grid grid-cols-3 gap-1 rounded-lg bg-white p-1" role="group" aria-label={`Attendance for ${student.name} (${student.rollNumber})`}>
                  {statusOptions.map(option => {
                    const selected = student.status === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => updateStudentStatus(student.id, option.id)}
                        className={`h-8 rounded-md px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/30 ${
                          selected
                            ? option.id === 'present'
                              ? 'bg-emerald-700 text-white'
                              : option.id === 'late'
                                ? 'bg-amber-700 text-white'
                                : 'bg-red-600 text-white'
                            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-border pt-4">
          <Button
            onClick={handleSubmitAttendance}
            className="h-12 w-full rounded-lg bg-primary font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Send className="mr-2 h-5 w-5" />
            Submit attendance
          </Button>
          <p className="mt-2 text-center text-xs leading-5 text-muted-foreground">
            Submission updates the shared browser demo ledger so the parent dashboard can reflect the same session.
          </p>
        </div>
      </div>
    </div>
  );
};

export default StudentAttendanceManager;
