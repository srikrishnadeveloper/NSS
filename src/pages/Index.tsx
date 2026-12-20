import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { Shield, User, Users, ArrowRight, Activity, CreditCard, ClipboardCheck, CheckCircle2 } from 'lucide-react';
import PWAInstallPrompt from '@/components/PWAInstallPrompt';
import { findRegisteredParent, setActiveParentStudent } from '@/lib/demo-store';

type RoleId = 'admin' | 'coach' | 'parent';

const roles = [
  {
    id: 'admin' as const,
    title: 'Administrator',
    subtitle: 'Register students, review fees, attendance and reports',
    icon: Shield,
    accent: 'red',
  },
  {
    id: 'coach' as const,
    title: 'Coach',
    subtitle: 'Check in, mark attendance, publish training updates',
    icon: User,
    accent: 'blue',
  },
  {
    id: 'parent' as const,
    title: 'Parent',
    subtitle: 'Follow progress, attendance, payments and coach notes',
    icon: Users,
    accent: 'green',
  },
];

const proofItems = [
  {
    icon: ClipboardCheck,
    title: 'Attendance in context',
    text: 'Coach submissions become visible to parents without another register.',
  },
  {
    icon: CreditCard,
    title: 'Fees without chasing',
    text: 'Paid, due and upcoming states stay attached to each student record.',
  },
  {
    icon: Activity,
    title: 'Training evidence',
    text: 'Drills and activity updates travel with the same learner profile.',
  },
];

const Index = () => {
  const [selectedRole, setSelectedRole] = useState<RoleId | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedRole) {
      toast({
        variant: 'destructive',
        title: 'Choose a role',
        description: 'Select administrator, coach or parent before continuing.',
      });
      return;
    }

    if (!username.trim() || !password) {
      toast({
        variant: 'destructive',
        title: 'Missing credentials',
        description: 'Enter both username and password.',
      });
      return;
    }

    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 650));

    if (selectedRole === 'parent') {
      const isDemoFamily = username.trim().toLowerCase() === 'parent' && password === 'demo';
      const registeredParent = isDemoFamily ? undefined : await findRegisteredParent(username.trim(), password);

      if (!isDemoFamily && !registeredParent) {
        toast({
          variant: 'destructive',
          title: 'Parent credentials not found',
          description: 'Use parent/demo for the sample family or credentials generated during registration.',
        });
        setIsLoading(false);
        return;
      }

      setActiveParentStudent(registeredParent?.id || '');
    }

    toast({
      title: 'Signed in',
      description: `${roles.find(role => role.id === selectedRole)?.title} dashboard is ready.`,
    });

    navigate(`/${selectedRole}/dashboard`);
    setIsLoading(false);
  };

  const selectedRoleTitle = roles.find(role => role.id === selectedRole)?.title;

  return (
    <div className="nss-login min-h-screen text-slate-900">
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-5 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="nss-crest-tile">
              <img
                src="/brand/crest.png"
                alt="National Sports School crest"
                className="h-11 w-auto object-contain"
              />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-950 sm:text-base">National Sports School</p>
              <p className="text-sm text-slate-500">School portal</p>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="grid flex-1 items-center gap-8 py-8 lg:grid-cols-[1fr_0.78fr] lg:gap-14 lg:py-10">
          <section className="relative order-2 max-w-3xl lg:order-1">
            <div className="nss-lane-strip" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <p className="nss-kicker mb-4">One connected school day</p>
            <h1 className="max-w-2xl text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-slate-950 sm:text-5xl lg:text-[3.7rem]">
              Sports school operations, clear enough for every family.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Register a student once, then keep coaching, attendance, fees, parent updates and training evidence connected in one calm portal.
            </p>

            <div className="nss-proof-grid mt-8 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3" tabIndex={0} role="region" aria-label="Programme statistics">
              {proofItems.map(item => {
                const Icon = item.icon;
                return (
                  <article className="nss-stat-card" key={item.title}>
                    <span className="nss-proof-icon"><Icon className="h-4 w-4" /></span>
                    <strong>{item.title}</strong>
                    <span>{item.text}</span>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="nss-access-panel order-1 lg:order-2" aria-label="Role login">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="nss-kicker">Sign in</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Choose your role</h2>
                <p className="mt-1 text-sm leading-6 text-slate-500">Each role opens a focused workspace.</p>
              </div>
            </div>

            <div className="grid gap-3" role="group" aria-label="Available roles">
              {roles.map(role => {
                const Icon = role.icon;
                const isSelected = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRole(role.id)}
                    className={`nss-role-card group nss-role-${role.accent} ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                  >
                    <span className="nss-role-icon"><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1 text-left">
                      <span className="nss-role-title block text-sm font-semibold text-slate-950 sm:text-base">{role.title}</span>
                      <span className="nss-role-subtitle mt-0.5 block text-sm leading-5 text-slate-500">{role.subtitle}</span>
                    </span>
                    {isSelected ? (
                      <CheckCircle2 className="h-5 w-5 flex-none text-blue-600" aria-label="Selected" />
                    ) : (
                      <ArrowRight className="h-4 w-4 flex-none text-slate-400 transition-transform group-hover:translate-x-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-4 border-t border-slate-200 pt-5">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-sm font-medium text-slate-700">Username</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={event => setUsername(event.target.value)}
                  placeholder={selectedRole === 'parent' ? 'Registered parent username' : 'Enter username'}
                  className="nss-input h-11"
                  autoComplete="username"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-slate-700">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  placeholder="Enter password"
                  className="nss-input h-11"
                  autoComplete="current-password"
                />
              </div>
              <Button
                type="submit"
                disabled={!selectedRole || isLoading}
                className="nss-submit h-11 w-full text-sm font-semibold"
              >
                {isLoading ? 'Opening dashboard…' : selectedRole ? `Continue as ${selectedRoleTitle}` : 'Select a role to continue'}
              </Button>
              <p className="text-center text-xs leading-5 text-slate-500">
                Demo access accepts any administrator or coach credentials. Use parent/demo for the sample family or credentials generated during registration.
              </p>
            </form>
          </section>
        </main>
      </div>
      <PWAInstallPrompt />
    </div>
  );
};

export default Index;
