
import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { User } from '../types';

const NavLink: React.FC<{ to: string, icon: React.ReactNode, label: string, active: boolean, collapsed: boolean, onClick?: () => void }> = ({ to, icon, label, active, collapsed, onClick }) => (
  <Link
    to={to}
    onClick={onClick}
    title={collapsed ? label : ''}
    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group relative ${
      active 
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' 
        : 'text-slate-500 hover:bg-slate-100 hover:text-indigo-600'
    } ${collapsed ? 'justify-center px-0 w-12 mx-auto' : ''}`}
  >
    <span className={`transition-colors ${active ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'}`}>
      {icon}
    </span>
    {!collapsed && <span className="font-medium whitespace-nowrap overflow-hidden transition-all duration-300">{label}</span>}
  </Link>
);

export const Layout: React.FC<{ children: React.ReactNode, isOnline: boolean, user: User, onLogout: () => void }> = ({ children, isOnline, user, onLogout }) => {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 1024);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false);
      else setSidebarOpen(true);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Painel Geral';
    if (path === '/employees') return 'Colaboradores';
    if (path === '/inventory') return 'Estoque';
    if (path === '/movements') return 'Histórico de Movimentações';
    if (path === '/ppe') return 'EPIs';
    if (path === '/assets') return 'Patrimônio';
    if (path === '/equipment') return 'Equipamentos';
    if (path === '/certificates') return 'Certificados';
    if (path === '/documents') return 'Documentos';
    if (path === '/departments') return 'Departamentos';
    if (path === '/users') return 'Gestão de Usuários';
    if (path === '/help') return 'Central de Ajuda';
    return 'LN - Sistema';
  };

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {isMobile && sidebarOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-30 transition-opacity" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`
        fixed inset-y-0 left-0 z-40 bg-white border-r border-slate-200 transition-all duration-300 ease-in-out transform
        ${sidebarOpen ? 'w-64' : isMobile ? '-translate-x-full w-64' : 'w-20'}
        flex flex-col shadow-xl lg:shadow-none
      `}>
        <div className={`p-6 flex items-center transition-all ${sidebarOpen ? 'justify-between' : 'justify-center'}`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-indigo-100">
              <span className="text-white font-black text-xl">LN</span>
            </div>
            {sidebarOpen && <h1 className="text-xl font-bold text-slate-800 tracking-tight whitespace-nowrap animate-fade-in">Sistema</h1>}
          </div>
          
          {!isMobile && (
            <button onClick={toggleSidebar} className={`p-1.5 rounded-lg border border-slate-100 bg-white hover:bg-slate-50 text-slate-400 hover:text-indigo-600 shadow-sm transition-all absolute -right-3 top-8 z-50`}>
              <svg className={`w-4 h-4 transition-transform duration-300 ${!sidebarOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" /></svg>
            </button>
          )}

          {isMobile && sidebarOpen && (
            <button onClick={() => setSidebarOpen(false)} className="p-2 text-slate-400 hover:text-indigo-600"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg></button>
          )}
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1 custom-scrollbar overflow-y-auto overflow-x-hidden">
          <NavLink collapsed={!sidebarOpen} to="/" label="Painel" active={location.pathname === '/'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>} />
          
          <div className="pt-2 pb-1"><p className={`px-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ${!sidebarOpen ? 'text-center px-0' : ''}`}>{sidebarOpen ? 'Corporativo' : 'Corp'}</p></div>
          <NavLink collapsed={!sidebarOpen} to="/departments" label="Setores" active={location.pathname === '/departments'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5" /></svg>} />
          <NavLink collapsed={!sidebarOpen} to="/employees" label="Equipe" active={location.pathname === '/employees'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>} />
          
          <div className="pt-2 pb-1"><p className={`px-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ${!sidebarOpen ? 'text-center px-0' : ''}`}>{sidebarOpen ? 'Materiais' : 'Mat'}</p></div>
          <NavLink collapsed={!sidebarOpen} to="/inventory" label="Estoque" active={location.pathname === '/inventory'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>} />
          <NavLink collapsed={!sidebarOpen} to="/movements" label="Movimentações" active={location.pathname === '/movements'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>} />
          <NavLink collapsed={!sidebarOpen} to="/ppe" label="EPIs" active={location.pathname === '/ppe'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>} />
          
          <div className="pt-2 pb-1"><p className={`px-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ${!sidebarOpen ? 'text-center px-0' : ''}`}>{sidebarOpen ? 'Ativos' : 'Ativ'}</p></div>
          <NavLink collapsed={!sidebarOpen} to="/assets" label="Patrimônio" active={location.pathname === '/assets'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745V21a2 2 0 002 2h14a2 2 0 002-2v-7.745zM21 8a2 2 0 00-2-2h-5V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2H3a2 2 0 00-2 2v3h20V8z" /></svg>} />
          <NavLink collapsed={!sidebarOpen} to="/equipment" label="Equipamentos" active={location.pathname === '/equipment'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>} />
          <NavLink collapsed={!sidebarOpen} to="/certificates" label="Certificados" active={location.pathname === '/certificates'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>} />

          <div className="pt-2 pb-1"><p className={`px-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ${!sidebarOpen ? 'text-center px-0' : ''}`}>{sidebarOpen ? 'Documentos' : 'Doc'}</p></div>
          <NavLink collapsed={!sidebarOpen} to="/documents" label="Documentos" active={location.pathname === '/documents'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>} />

          <div className="pt-4 border-t border-slate-100 mt-4">
            <NavLink collapsed={!sidebarOpen} to="/users" label="Usuários" active={location.pathname === '/users'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>} />
            <NavLink collapsed={!sidebarOpen} to="/help" label="Central de Ajuda" active={location.pathname === '/help'} icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} />
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className={`flex items-center gap-3 p-3 rounded-xl bg-slate-100 group transition-all duration-300 ${!sidebarOpen ? 'justify-center px-2' : ''}`}>
            <div className="w-10 h-10 rounded-full bg-indigo-200 flex items-center justify-center font-bold text-indigo-700 flex-shrink-0">{user.name.charAt(0)}</div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0 animate-fade-in">
                <p className="text-sm font-semibold text-slate-800 truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate uppercase tracking-tighter font-bold">{user.role}</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className={`flex-1 flex flex-col min-w-0 overflow-hidden transition-all duration-300 ease-in-out ${sidebarOpen ? 'pl-64' : isMobile ? 'pl-0' : 'pl-20'}`}>
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 flex-shrink-0 z-10 shadow-sm">
          <div className="flex items-center gap-3">
            {isMobile && (
              <button onClick={() => setSidebarOpen(true)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
              </button>
            )}
            <h2 className="text-base lg:text-lg font-semibold text-slate-700 truncate max-w-[150px] sm:max-w-none">{getPageTitle()}</h2>
          </div>
          <div className="flex items-center gap-2 lg:gap-4">
            <div className={`flex items-center gap-1.5 px-2 lg:px-3 py-1 rounded-full text-[10px] lg:text-xs font-semibold ${isOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
              <div className={`w-1.5 h-1.5 lg:w-2 lg:h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
              <span className="hidden sm:inline">{isOnline ? 'Sincronizado' : 'Offline'}</span>
              <span className="sm:hidden">{isOnline ? 'On' : 'Off'}</span>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar">{children}</div>
      </main>
    </div>
  );
};
