import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  Sliders,
  History,
  Layers,
  CreditCard,
  IdCard,
  ShoppingBag,
  Youtube,
  UserSquare2,
  Shield,
  Code2,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import CreditWidget from './CreditWidget';
import BrandLogo from './BrandLogo';
import { cn } from '../utils/cn';

const mainLinks = [
  { to: '/dashboard', label: 'Studio Editor', icon: Sliders },
  { to: '/history', label: 'My Creations', icon: History },
  { to: '/batch', label: 'Batch Studio', icon: Layers },
  { to: '/pricing', label: 'Credits & Plans', icon: CreditCard },
];

const toolLinks = [
  { to: '/tools/passport', label: 'Passport Maker', icon: IdCard },
  { to: '/tools/product', label: 'Seller Studio', icon: ShoppingBag },
  { to: '/tools/thumbnail', label: 'Thumbnail Maker', icon: Youtube },
  { to: '/tools/headshot', label: 'Headshot Studio', icon: UserSquare2 },
];

const mobileTabs = [
  { to: '/dashboard', label: 'Studio', icon: Sliders },
  { to: '/tools/passport', label: 'Passport', icon: IdCard },
  { to: '/batch', label: 'Batch', icon: Layers },
  { to: '/history', label: 'History', icon: History },
  { to: '/pricing', label: 'Credits', icon: CreditCard },
];

function SidebarItem({ to, label, icon: Icon }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'relative flex items-center gap-3 h-10 px-3.5 rounded-xl text-[13.5px] transition-all duration-150',
          isActive
            ? 'bg-[#FFF1E8] text-[#191817] font-semibold'
            : 'text-[#5A5650] hover:text-[#191817] hover:bg-[#FFF3E6]/80 font-medium'
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#FF5C28]" />
          )}
          <Icon
            className={cn('w-4 h-4 shrink-0', isActive ? 'text-[#FF5C28]' : 'text-[#9A948C]')}
            strokeWidth={1.8}
          />
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <aside className="w-[240px] shrink-0 bg-[#FFFBF5] border-r border-[#EDE6DA] flex flex-col justify-between h-screen sticky top-0">
      <div className="p-4 flex flex-col gap-6 overflow-y-auto">
        <Link to="/" className="px-1.5 pt-1">
          <BrandLogo variant="light" size="sm" showSubtitle />
        </Link>

        <div className="space-y-1">
          <div className="px-3.5 pb-1 text-[11px] font-semibold text-[#9A948C]">Workspace</div>
          {mainLinks.map((item) => (
            <SidebarItem key={item.to} {...item} />
          ))}
        </div>

        <div className="space-y-1">
          <div className="px-3.5 pb-1 text-[11px] font-semibold text-[#9A948C]">Quick tools</div>
          {toolLinks.map((item) => (
            <SidebarItem key={item.to} {...item} />
          ))}
        </div>

        <div className="space-y-1">
          <div className="px-3.5 pb-1 text-[11px] font-semibold text-[#9A948C]">More</div>
          <SidebarItem to="/api-docs" label="Developer API" icon={Code2} />
          {user?.isAdmin && <SidebarItem to="/admin" label="Admin Panel" icon={Shield} />}
        </div>
      </div>

      <div className="p-4 border-t border-[#EDE6DA] bg-[#FFF8EE]/60 space-y-3">
        <CreditWidget />
        <div className="flex items-center justify-between gap-2 pt-1">
          <Link
            to="/profile"
            className="flex items-center gap-2.5 min-w-0 flex-1 p-1.5 -ml-1.5 rounded-xl hover:bg-[#FFF3E6] transition-colors"
            title="View your profile"
          >
            <span className="w-8 h-8 rounded-full bg-[#FF5C28] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
              {(user?.name || 'Z')[0].toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#191817] truncate">
                {user?.name || 'Studio User'}
              </div>
              <div className="text-[11px] text-[#9A948C] truncate">{user?.email}</div>
            </div>
          </Link>
          <button
            onClick={handleLogout}
            className="p-2 rounded-full text-[#9A948C] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>
    </aside>
  );
}

export function MobileBottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#FFFBF5]/95 backdrop-blur-md border-t border-[#EDE6DA] px-2 flex items-center justify-around">
      {mobileTabs.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-medium transition-colors',
              isActive ? 'text-[#FF5C28]' : 'text-[#9A948C]'
            )
          }
        >
          <item.icon className="w-5 h-5" strokeWidth={1.8} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
