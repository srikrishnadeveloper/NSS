import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { Shield, User, Users, ArrowRight, Activity, CreditCard, ClipboardCheck } from 'lucide-react';
import PWAInstallPrompt from '@/components/PWAInstallPrompt';
import { findRegisteredParent, setActiveParentStudent } from '@/lib/demo-store';

type RoleId = 'admin' | 'coach' | 'parent';

const roles = [
  {
    id: 'admin' as const,
    title: 'Administrator',
    subtitle: 'Students, fees, attendance and reports',
    icon: Shield,
    accent: 'red',
  },
  {
    id: 'coach' as const,
    title: 'Coach',
    subtitle: 'Check in, mark attendance, publish drills',
    icon: User,
    accent: 'cyan',
  },
  {
    id: 'parent' as const,
    title: 'Parent',
    subtitle: 'Progress, coach updates and payments',
    icon: Users,
    accent: 'green',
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
      const registeredParent = findRegisteredParent(username.trim(), password);
      setActiveParentStudent(registeredParent?.id || '');
    }

    toast({
      title: 'Access granted',
      description: `${roles.find(role => role.id === selectedRole)?.title} console is ready.`,
    });

    navigate(`/${selectedRole}/dashboard`);
    setIsLoading(false);
  };

  return (
    <div className="nss-login min-h-screen overflow-hidden text-slate-100">
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-6 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/lovable-uploads/33900580-8f8e-4c8d-b6d6-511af21db8ca.png"
              alt="National Sports School crest"
              className="h-14 w-auto object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.35)] sm:h-16"
            />
            <div>
              <p className="nss-kicker">National Sports School</p>
              <p className="text-sm text-slate-400">operations access</p>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs uppercase tracking-[0.2em] text-slate-300 md:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.9)]" />
            demo roster live
          </div>
        </header>

        <main className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.78fr] lg:gap-14">
          <section className="relative">
            <div className="nss-lane-marker" aria-hidden="true" />
            <p className="nss-kicker mb-4">one school day, three control rooms</p>
            <h1 className="max-w-3xl text-5xl font-black uppercase leading-[0.88] tracking-[-0.055em] text-white sm:text-7xl lg:text-8xl">
              Matchday
              <span className="block text-transparent nss-outline-text">operations</span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              Register a student once, then watch the same record travel through coaching,
              attendance, fees, parent updates and performance evidence.
            </p>

            <div className="nss-proof-grid mt-9 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="nss-stat-card">
                <ClipboardCheck className="h-5 w-5 text-red-300" />
                <strong>attendance</strong>
                <span>coach submissions reach parents</span>
              </div>
              <div className="nss-stat-card">
                <CreditCard className="h-5 w-5 text-cyan-300" />
                <strong>fee control</strong>
                <span>paid, due and upcoming states</span>
              </div>
              <div className="nss-stat-card">
                <Activity className="h-5 w-5 text-emerald-300" />
                <strong>training proof</strong>
                <span>shared drills and activity updates</span>
              </div>
            </div>
          </section>

          <section className="nss-access-panel" aria-label="Role login">
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <p className="nss-kicker">access console</p>
                <h2 className="mt-2 text-2xl font-bold text-white">Choose your lane</h2>
              </div>
              <span className="rounded-full border border-white/10 px-3 py-1 font-mono text-xs text-slate-400">NSS/26</span>
            </div>

            <div className="grid gap-3">
              {roles.map(role => {
                const Icon = role.icon;
                const isSelected = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRole(role.id)}
                    className={`nss-role-card nss-role-${role.accent} ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                  >
                    <span className="nss-role-icon"><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block font-semibold text-white">{role.title}</span>
                      <span className="mt-0.5 block text-sm text-slate-400">{role.subtitle}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-1" />
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-xs uppercase tracking-[0.18em] text-slate-400">Username</Label>
                <Input
                  id="username"
                  value={username}
                  onChange={event => setUsername(event.target.value)}
                  placeholder={selectedRole === 'parent' ? 'Registered parent username' : 'Enter username'}
                  className="nss-input h-12"
                  autoComplete="username"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-xs uppercase tracking-[0.18em] text-slate-400">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  placeholder="Enter password"
                  className="nss-input h-12"
                  autoComplete="current-password"
                />
              </div>
              <Button
                type="submit"
                disabled={!selectedRole || isLoading}
                className="nss-submit h-12 w-full text-sm font-bold uppercase tracking-[0.18em]"
              >
                {isLoading ? 'Opening console…' : selectedRole ? `Enter ${roles.find(role => role.id === selectedRole)?.title}` : 'Select role to continue'}
              </Button>
              <p className="text-center text-xs leading-5 text-slate-500">
                Demo access accepts any administrator or coach credentials. Parent login can reuse credentials generated during registration.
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
