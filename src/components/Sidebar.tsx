import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FolderOpen, Users, Bell, Upload, LayoutDashboard, CircleUser as UserCircle, HelpCircle, Server, Building, BarChart, Menu, X, Key, Globe, Calendar, Crown, Package, Truck, Wrench, DollarSign, FileText, ClipboardList, Plus, Zap, Archive } from 'lucide-react';
import { useEnhancedPermissions } from '../hooks/useEnhancedPermissions';
import { SystemModule, canArchiveProjects, isWorkplaceAccount, WORKPLACE_HIDDEN_NAV_PATHS } from '../types/userRoles';
import { useTabContext } from '../contexts/TabContext';
import { supabase } from '../lib/supabase';
import ewpLogo from '../assets/ewp-logo.png';
import processLogo from '../assets/process-logo.png';

const navItems = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Startpagina', module: 'dashboard' as SystemModule },
  { path: '/projects', icon: FolderOpen, label: 'Projecten', module: 'projects' as SystemModule },
  { path: '/verdelers', icon: Server, label: 'Verdelers', module: 'verdelers' as SystemModule },
  { path: '/clients', icon: Building, label: 'Klanten', module: 'clients' as SystemModule },
  { path: '/urenstaat-verlof', icon: FileText, label: 'Urenstaat & Verlof', module: undefined },
  { path: '/verlof-meldingen', icon: Bell, label: 'Meldingen', module: 'worksheets' as SystemModule },
  { path: '/meldingen', icon: Wrench, label: 'EWP Services', module: 'meldingen' as SystemModule },
  { path: '/personeelsbeheer', icon: ClipboardList, label: 'Personeelsbeheer', module: 'worksheets' as SystemModule },
  { path: '/uploads', icon: Upload, label: 'Uploads', module: 'uploads' as SystemModule },
  { path: '/gebruikers', icon: Users, label: 'Gebruikers', module: 'gebruikers' as SystemModule },
  { path: '/access-codes', icon: Key, label: 'Toegangscodes', module: 'access_codes' as SystemModule },
  { path: '/client-portals', icon: Globe, label: 'Klant Portals', module: 'client_portals' as SystemModule },
  { path: '/insights', icon: BarChart, label: 'Inzichten', module: 'insights' as SystemModule },
];

const bottomNavItems = [
  { path: '/account', icon: UserCircle, label: 'Mijn account', module: 'account' as SystemModule },
  { path: '/historie', icon: Archive, label: 'Historie', module: undefined, archiveOnly: true },
  { path: '/pdf-optimizer', icon: Zap, label: 'PDF Optimizer', module: 'gebruikers' as SystemModule, adminOnly: true },
  { path: '/help', icon: HelpCircle, label: 'Help', module: undefined },
];

const Sidebar = () => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [viewAsRole, setViewAsRole] = useState<string>('admin');
  const { openTab } = useTabContext();

  // Load user data directly without using the hook to avoid dependency issues
  useEffect(() => {
    const loadUser = () => {
      try {
        const currentUserId = localStorage.getItem('currentUserId');
        console.log('🔍 SIDEBAR: Loading user with ID:', currentUserId);
        
        if (!currentUserId) {
          console.log('❌ SIDEBAR: No current user ID found');
          setUserLoading(false);
          return;
        }

        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const user = users.find((u: any) => u.id === currentUserId);
        console.log('👤 SIDEBAR: Found user:', user?.username, 'Role:', user?.role);
        
        if (user) {
          setCurrentUser(user);
          console.log('✅ SIDEBAR: Current user set:', user.username);
        } else {
          console.log('❌ SIDEBAR: User not found in localStorage');
        }
      } catch (error) {
        console.error('❌ SIDEBAR: Error loading user:', error);
      } finally {
        setUserLoading(false);
      }
    };

    loadUser();

    // Load initial viewAsRole state
    const initialRole = localStorage.getItem('viewAsRole') || 'admin';
    setViewAsRole(initialRole);

    // Listen for storage changes (when role is changed)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'viewAsRole') {
        setViewAsRole(e.newValue || 'admin');
      }
    };

    // Listen for custom event (for same-tab changes)
    const handleViewChange = () => {
      const newRole = localStorage.getItem('viewAsRole') || 'admin';
      setViewAsRole(newRole);
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('viewAsProjectleiderChanged', handleViewChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('viewAsProjectleiderChanged', handleViewChange);
    };
  }, []);

  const [pendingMeldingenCount, setPendingMeldingenCount] = useState(0);

  useEffect(() => {
    if (!currentUser) return;

    const fetchPendingCount = async () => {
      const myLocations: string[] = currentUser.assigned_locations || [];

      const [{ data: leaveData }, { data: vacationData }] = await Promise.all([
        supabase.from('leave_requests').select('*, user:users!leave_requests_user_id_fkey(assigned_locations)').eq('status', 'pending'),
        supabase.from('vacation_requests').select('*, user:users!vacation_requests_user_id_fkey(assigned_locations)').eq('status', 'pending')
      ]);

      const hasOverlap = (userLocations: string[] | null) => {
        if (myLocations.length === 0) return true;
        if (!userLocations || userLocations.length === 0) return true;
        return myLocations.some(loc => userLocations.includes(loc));
      };

      const filteredLeave = (leaveData || []).filter(r => hasOverlap(r.user?.assigned_locations));
      const filteredVacation = (vacationData || []).filter(r => hasOverlap(r.user?.assigned_locations));
      setPendingMeldingenCount(filteredLeave.length + filteredVacation.length);
    };

    fetchPendingCount();
    const interval = setInterval(fetchPendingCount, 30000);
    return () => clearInterval(interval);
  }, [currentUser]);

  const hasModuleAccess = (module?: SystemModule) => {
    if (!module) return true;
    if (!currentUser) {
      console.log('❌ SIDEBAR: No current user available for module access check', { userLoading });
      return false;
    }

    // Check if admin is viewing as another role
    const effectiveRole = currentUser.role === 'admin' ? viewAsRole : currentUser.role;

    // Admin users have access to everything (unless viewing as another role)
    if (currentUser.role === 'admin' && viewAsRole === 'admin') {
      console.log('✅ SIDEBAR: Admin user - access granted to', module);
      return true;
    }

    // Special access for specific users to worksheets (Personeelsbeheer)
    if (['Annemieke', 'Sylvia Guth', 'Kevin Rombout'].includes(currentUser.username) && module === 'worksheets') {
      return true;
    }

    // If admin is viewing as another role, treat them as that role
    if (effectiveRole === 'projectleider') {
      console.log('🔍 SIDEBAR: Admin viewing as projectleider - checking projectleider permissions for', module);
      // Projectleider has access to specific modules
      const projectleiderModules = ['dashboard', 'projects', 'clients', 'verdelers', 'insights', 'uploads', 'account', 'meldingen', 'access_codes', 'client_portals'];
      const hasAccess = projectleiderModules.includes(module);
      console.log('✅ SIDEBAR: Projectleider access to', module, ':', hasAccess);
      return hasAccess;
    }

    // Check specific module permissions
    const modulePermissions = currentUser.permissions?.[module];
    const hasAccess = modulePermissions?.read || false;
    console.log(`🔍 SIDEBAR: Module access check for ${module}:`, hasAccess, 'User:', currentUser.username);
    console.log(`🔍 SIDEBAR: Module permissions:`, modulePermissions);

    return hasAccess;
  };

  // Show loading state while user data is being loaded
  if (userLoading) {
    return (
      <div className="hidden lg:flex w-64 bg-[#1E2530]/80 backdrop-blur-lg border-r border-white/10 text-white h-screen fixed left-0 top-0 flex-col overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500"></div>
            <span className="ml-2 text-sm">Laden...</span>
          </div>
        </div>
      </div>
    );
  }

  const NavContent = () => (
    <>
      <div className="p-4 md:p-6">
        <div className="flex items-center justify-center mb-6 md:mb-8">
          <img
            src={ewpLogo}
            alt="EWP Paneelbouw"
            className="h-16 md:h-20 max-w-[200px] md:max-w-[250px] object-contain mx-auto"
          />
        </div>

        <nav className="space-y-1 md:space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            if (!hasModuleAccess(item.module)) return null;
            if (isWorkplaceAccount(currentUser?.username) && WORKPLACE_HIDDEN_NAV_PATHS.includes(item.path)) return null;

            return (
              <div key={item.path} className="group relative flex items-center">
                <Link
                  to={item.path}
                  className={`flex-1 flex items-center space-x-3 p-3 rounded-lg transition-all min-h-[44px] ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-blue-400 text-white shadow-lg'
                      : 'text-gray-400 hover:bg-[#2A303C]/80 hover:text-white'
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Icon size={20} />
                  <span className="text-base">{item.label}</span>
                  {item.path === '/verlof-meldingen' && pendingMeldingenCount > 0 && (
                    <span className="bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center ml-auto">
                      {pendingMeldingenCount}
                    </span>
                  )}
                </Link>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    openTab({
                      title: item.label,
                      path: item.path,
                      icon: <Icon size={16} />
                    });
                    setIsMobileMenuOpen(false);
                  }}
                  className="absolute right-2 opacity-0 lg:group-hover:opacity-100 p-1.5 bg-blue-500/20 hover:bg-blue-500/40 rounded transition-all"
                  title="Open in nieuw tabblad"
                >
                  <Plus size={14} />
                </button>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-4 md:p-6 border-t border-white/10">
        <nav className="space-y-1 md:space-y-2">
          {bottomNavItems.map((item: any) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            if (item.adminOnly && currentUser?.role !== 'admin') return null;
            if (item.archiveOnly && !canArchiveProjects(currentUser?.username)) return null;
            if (!hasModuleAccess(item.module)) return null;
            if (isWorkplaceAccount(currentUser?.username) && WORKPLACE_HIDDEN_NAV_PATHS.includes(item.path)) return null;

            return (
              <div key={item.path} className="group relative flex items-center">
                <Link
                  to={item.path}
                  className={`flex-1 flex items-center space-x-3 p-3 rounded-lg transition-all min-h-[44px] ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-blue-400 text-white shadow-lg'
                      : 'text-gray-400 hover:bg-[#2A303C]/80 hover:text-white'
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Icon size={20} />
                  <span className="text-base">{item.label}</span>
                </Link>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    openTab({
                      title: item.label,
                      path: item.path,
                      icon: <Icon size={16} />
                    });
                    setIsMobileMenuOpen(false);
                  }}
                  className="absolute right-2 opacity-0 lg:group-hover:opacity-100 p-1.5 bg-blue-500/20 hover:bg-blue-500/40 rounded transition-all"
                  title="Open in nieuw tabblad"
                >
                  <Plus size={14} />
                </button>
              </div>
            );
          })}
        </nav>

        <div className="mt-6 md:mt-8 pt-4 border-t border-white/10">
          <div className="flex items-center justify-center">
            <img
              src={processLogo}
              alt="Process Improvement"
              className="h-6 md:h-8 object-contain"
            />
          </div>
          <p className="text-center text-xs md:text-sm text-gray-400 mt-2">
            Powered by Process Improvement B.V.
          </p>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Top bar for tablet and mobile */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-14 z-[60] bg-[#1E2530]/95 backdrop-blur-lg border-b border-white/10 flex items-center justify-between px-4">
        <Link to="/dashboard" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center h-full py-2">
          <img src={ewpLogo} alt="EWP Paneelbouw" className="h-9 object-contain" />
        </Link>
        <button
          className="p-2 rounded-lg hover:bg-white/10 min-h-[44px] min-w-[44px] flex items-center justify-center"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-label={isMobileMenuOpen ? 'Menu sluiten' : 'Menu openen'}
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile navigation */}
      {isMobileMenuOpen && (
        <div className="mobile-nav pt-14" onClick={(e) => { if (e.target === e.currentTarget) setIsMobileMenuOpen(false); }}>
          <div className="mobile-nav-content safe-area-padding sm:max-w-sm sm:border-r sm:border-white/10 sm:bg-[#1E2530]">
            <NavContent />
          </div>
        </div>
      )}

      {/* Desktop navigation */}
      <div className="hidden lg:flex w-64 bg-[#1E2530]/80 backdrop-blur-lg border-r border-white/10 text-white h-screen fixed left-0 top-0 flex-col overflow-y-auto">
        <NavContent />
      </div>
    </>
  );
};

export default Sidebar;