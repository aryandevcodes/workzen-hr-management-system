import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  CalendarDays, 
  ClipboardCheck, 
  DollarSign, 
  TrendingUp,
  Settings,
  FileText,
  Building2,
  Bot,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

interface NavigationItem {
  name: string;
  href: string;
  icon: any;
  requiredRoles?: string[]; 
}

const navigation: NavigationItem[] = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Employees', href: '/employees', icon: Users, requiredRoles: ['ADMIN', 'HR_MANAGER'] },
  { name: 'Leave Management', href: '/leave', icon: CalendarDays },
  { name: 'Attendance', href: '/attendance', icon: ClipboardCheck },
  { name: 'Payroll', href: '/payroll', icon: DollarSign, requiredRoles: ['ADMIN', 'PAYROLL_OFFICER'] },
  { name: 'Performance', href: '/performance', icon: TrendingUp },
  { name: 'Reports', href: '/reports', icon: FileText, requiredRoles: ['ADMIN', 'HR_MANAGER'] },
  { name: 'Policy AI', href: '/policy-assistant', icon: Bot },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export default function Sidebar() {
  const location = useLocation();
  const { hasRole, user } = useAuth();

  // Filter navigation items based on user role
  const accessibleNavigation = navigation.filter(item => {
    if (!item.requiredRoles || item.requiredRoles.length === 0) {
      return true;
    }
    return hasRole(item.requiredRoles);
  });

  // Use uploaded company logo if available, else fallback
  const logoUrl = user?.companyLogo || "https://cdn.freebiesupply.com/logos/large/2x/odoo-logo-png-transparent.png";

  return (
    <aside className="glass-sidebar flex h-screen w-64 shrink-0 flex-col text-slate-100">
      {/* Organization Logo and Name */}
      <div className="flex h-16 items-center border-b border-white/10 px-4">
        <div className="flex items-center gap-3">
          {user?.companyLogo ? (
            <img src={logoUrl} alt="WorkZen Logo" className="h-10 w-10 rounded-xl border border-white/20 object-cover shadow-md" />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-400 to-cyan-400 text-slate-950 shadow-lg shadow-blue-500/30">
              <Building2 className="h-5 w-5" />
            </div>
          )}
          <div className="flex flex-col">
            <h1 className="text-base font-bold tracking-tight text-white leading-tight">WorkZen</h1>
            <p className="text-[11px] font-medium uppercase tracking-wider text-cyan-200/75">HRMS Portal</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        {accessibleNavigation.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-gradient-to-r from-blue-500/90 to-cyan-500/80 text-white shadow-lg shadow-blue-500/25 ring-1 ring-white/25'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              )}
            >
              <item.icon className={cn('h-4 w-4 transition-transform duration-200', isActive ? 'scale-110' : 'group-hover:scale-105')} />
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3.5">
        <div className="rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-white/10">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-200/80">Signed in as</p>
          <p className="truncate text-xs font-medium text-white mt-0.5">{user?.email || 'WorkZen User'}</p>
          <p className="text-[11px] text-slate-300/80 capitalize mt-0.5">
            {user?.role?.toLowerCase().replace('_', ' ') || 'member'}
          </p>
        </div>
      </div>
    </aside>
  );
}
