import React, { useState } from 'react';
import { ServiceStatusBanner } from '../components/ServiceStatusBanner';
import { FloatingCommandDock } from '../components/FloatingCommandDock';
import { AmbientBackdrop, FloatingPanel } from '../components/FloatingMotion';
import { Sidebar } from '../components/Sidebar';
import { TopNav } from '../components/TopNav';

interface DashboardLayoutProps {
  title: string;
  breadcrumb: string;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  title,
  breadcrumb,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#05070B] text-slate-100 flex relative overflow-x-hidden">
      <AmbientBackdrop />
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <TopNav
          sectionTitle={title}
          breadcrumb={breadcrumb}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenQuickJump={() => setPaletteOpen(true)}
        />

        <main className="flex-1 px-4 pt-6 pb-24 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto space-y-6">
          <div className="no-print"><ServiceStatusBanner /></div>
          <FloatingPanel className="space-y-6">{children}</FloatingPanel>
        </main>
      </div>

      <FloatingCommandDock
        paletteOpen={paletteOpen}
        onOpenPalette={() => setPaletteOpen(true)}
        onClosePalette={() => setPaletteOpen(false)}
      />
    </div>
  );
};
