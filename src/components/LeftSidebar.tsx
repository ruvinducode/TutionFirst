import React, { useState } from 'react';
import { LanguageSwitcher } from '../lib/i18n';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: string;
  count?: number;
  href?: string;
  onClick?: () => void;
}

export interface SidebarActionItem {
  id: string;
  label: string;
  icon: string;
  tone?: 'default' | 'primary' | 'danger';
  onClick: () => void;
}

interface LeftSidebarProps {
  portalLabel: string;
  theme?: 'dark' | 'light';
  activeId: string;
  navItems: SidebarNavItem[];
  portalLinks: SidebarActionItem[];
  userCard?: {
    name: string;
    subtitle: string;
    meta?: string;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onBrandClick: () => void;
}

export function LeftSidebar({
  portalLabel,
  theme = 'dark',
  activeId,
  navItems,
  portalLinks,
  userCard,
  mobileOpen,
  onCloseMobile,
  onBrandClick,
}: LeftSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  const isDark = theme === 'dark';

  const containerBg = isDark
    ? 'bg-[#0B162C] text-slate-200 border-slate-800'
    : 'bg-white text-slate-800 border-slate-200';

  const dividerBorder = isDark ? 'border-slate-800' : 'border-slate-200';

  const renderInner = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className={`flex flex-col h-full justify-between ${containerBg}`}>
        {/* Top Brand + Collapse Control */}
        <div>
          <div
            className={`h-16 px-4 flex items-center justify-between gap-2 border-b ${dividerBorder}`}
          >
            <button
              type="button"
              onClick={() => {
                onBrandClick();
                if (isMobileDrawer) onCloseMobile();
              }}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
            >
              <span className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
                <i className="bi bi-mortarboard-fill text-base" aria-hidden="true" />
              </span>
              {!isCompact && (
                <div className="min-w-0">
                  <p
                    className={`font-display text-base font-bold tracking-tight truncate ${
                      isDark ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    TutionFirst
                  </p>
                  <p
                    className={`text-[11px] font-medium truncate ${
                      isDark ? 'text-blue-300' : 'text-blue-700'
                    }`}
                  >
                    {portalLabel}
                  </p>
                </div>
              )}
            </button>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close menu"
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  isDark
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <i className="bi bi-x-lg text-sm" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                aria-label={collapsed ? 'Expand sidebar menu' : 'Collapse sidebar menu'}
                title={collapsed ? 'Expand menu' : 'Collapse menu'}
                className={`p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer ${
                  isDark
                    ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <i
                  className={`bi ${collapsed ? 'bi-layout-sidebar-inset' : 'bi-layout-sidebar'} text-sm`}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>

          {/* Primary Navigation Items */}
          <nav className="p-3 space-y-1" aria-label={`${portalLabel} navigation`}>
            {!isCompact && (
              <p
                className={`px-3 pt-1 pb-2 text-[11px] font-semibold tracking-wide ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Navigation
              </p>
            )}

            {navItems.map((item) => {
              const active = activeId === item.id;
              const baseClasses = `w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? isDark
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-50 text-blue-800'
                  : isDark
                    ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`;

              const content = (
                <>
                  <span className="flex items-center gap-3 min-w-0">
                    <i
                      className={`bi ${item.icon} text-base shrink-0 ${
                        active
                          ? isDark
                            ? 'text-white'
                            : 'text-blue-700'
                          : isDark
                            ? 'text-slate-400'
                            : 'text-slate-500'
                      }`}
                      aria-hidden="true"
                    />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </span>
                  {!isCompact && typeof item.count === 'number' && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active
                          ? isDark
                            ? 'text-blue-100'
                            : 'text-blue-700'
                          : isDark
                            ? 'text-slate-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </>
              );

              if (item.href) {
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    title={isCompact ? item.label : undefined}
                    onClick={() => {
                      item.onClick?.();
                      if (isMobileDrawer) onCloseMobile();
                    }}
                    className={baseClasses}
                  >
                    {content}
                  </a>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  title={isCompact ? item.label : undefined}
                  onClick={() => {
                    item.onClick?.();
                    if (isMobileDrawer) onCloseMobile();
                  }}
                  className={baseClasses}
                >
                  {content}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Portal Switcher + Language + User Identity */}
        <div className={`p-3 border-t ${dividerBorder} space-y-2.5`}>
          {isCompact ? (
            <LanguageSwitcher variant="compact" />
          ) : (
            <div className="px-1 flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                <i className="bi bi-translate text-blue-400" aria-hidden="true" />
                <span>Language</span>
              </span>
              <LanguageSwitcher variant={isDark ? 'dark' : 'light'} />
            </div>
          )}

          {userCard && !isCompact && (
            <div
              className={`px-3 py-2.5 rounded-lg border ${
                isDark
                  ? 'bg-slate-900/70 border-slate-800'
                  : 'bg-slate-50 border-slate-200'
              }`}
            >
              <p
                className={`text-xs font-semibold truncate ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {userCard.name}
              </p>
              <p
                className={`text-[11px] font-mono truncate mt-0.5 ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {userCard.subtitle}
              </p>
              {userCard.meta && (
                <p
                  className={`text-[11px] truncate mt-0.5 ${
                    isDark ? 'text-blue-300' : 'text-blue-700'
                  }`}
                >
                  {userCard.meta}
                </p>
              )}
            </div>
          )}

          {!isCompact && portalLinks.length > 0 && (
            <p
              className={`px-3 pt-1 text-[11px] font-semibold tracking-wide ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Portals &amp; Account
            </p>
          )}

          <div className="space-y-1">
            {portalLinks.map((action) => {
              const toneStyle =
                action.tone === 'primary'
                  ? 'bg-blue-700 text-white hover:bg-blue-800'
                  : action.tone === 'danger'
                    ? isDark
                      ? 'text-slate-300 hover:bg-red-950/70 hover:text-red-300'
                      : 'text-slate-600 hover:bg-red-50 hover:text-red-700'
                    : isDark
                      ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900';

              return (
                <button
                  key={action.id}
                  type="button"
                  title={isCompact ? action.label : undefined}
                  onClick={() => {
                    action.onClick();
                    if (isMobileDrawer) onCloseMobile();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${toneStyle}`}
                >
                  <i className={`bi ${action.icon} text-sm shrink-0`} aria-hidden="true" />
                  {!isCompact && <span className="truncate">{action.label}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Left Menu Bar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen border-r transition-all duration-200 ${dividerBorder} ${
          collapsed ? 'w-[76px]' : 'w-[264px]'
        }`}
      >
        {renderInner(false)}
      </aside>

      {/* Mobile Slide-Over Left Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[276px] max-w-[85vw] h-full shadow-2xl">
            {renderInner(true)}
          </div>
        </div>
      )}
    </>
  );
}
