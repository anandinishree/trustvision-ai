import React from 'react';
import { motion } from 'motion/react';

/**
 * Ambient spatial backdrop with subtle slow-floating depth fields.
 * Uses strictly compositor-only transforms and preserves WCAG AA contrast.
 */
export const AmbientBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div className="absolute inset-0 forensic-grid-bg opacity-65" />
      <div
        className="animate-float-orb-a absolute -top-32 left-[8%] h-[420px] w-[420px] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(37, 99, 235, 0.11) 0%, transparent 70%)' }}
      />
      <div
        className="animate-float-orb-b absolute top-[28%] -right-24 h-[460px] w-[460px] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(14, 165, 233, 0.09) 0%, transparent 70%)' }}
      />
      <div
        className="animate-float-orb-a absolute -bottom-40 left-[35%] h-[380px] w-[380px] rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(59, 130, 246, 0.07) 0%, transparent 72%)' }}
      />
    </div>
  );
};

interface FloatingPanelProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  hoverLift?: boolean;
}

/**
 * Smooth spatial entrance + optional hover lift for cards and inspection modules.
 */
export const FloatingPanel: React.FC<FloatingPanelProps> = ({
  children,
  className = '',
  delay = 0,
  hoverLift = false,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={hoverLift ? { y: -3, transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] } } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface LevitatingSurfaceProps {
  children: React.ReactNode;
  className?: string;
  amplitude?: number;
  duration?: number;
  delay?: number;
}

/**
 * Gentle continuous live-floating surface for spotlight HUD overlays.
 */
export const LevitatingSurface: React.FC<LevitatingSurfaceProps> = ({
  children,
  className = '',
  amplitude = 6,
  duration = 6,
  delay = 0,
}) => {
  return (
    <motion.div
      animate={{ y: [-amplitude, amplitude, -amplitude] }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface LiveScanSweepProps {
  active?: boolean;
  tone?: 'cobalt' | 'cyan' | 'emerald';
  scannerMode?: boolean;
}

/**
 * Compositor-only live optical scan sweep for active forensic viewports.
 */
export const LiveScanSweep: React.FC<LiveScanSweepProps> = ({
  active = true,
  tone = 'cobalt',
  scannerMode = false,
}) => {
  if (!active) return null;
  const lineGradient =
    tone === 'cyan'
      ? 'linear-gradient(90deg, transparent 0%, rgba(56, 189, 248, 0.96) 50%, transparent 100%)'
      : tone === 'emerald'
      ? 'linear-gradient(90deg, transparent 0%, rgba(16, 185, 129, 0.9) 50%, transparent 100%)'
      : 'linear-gradient(90deg, transparent 0%, rgba(59, 130, 246, 0.96) 50%, transparent 100%)';

  const borderCornerColor =
    tone === 'cyan'
      ? 'border-sky-400/90'
      : tone === 'emerald'
      ? 'border-emerald-400/90'
      : 'border-blue-400/90';

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-10">
      {scannerMode && (
        <>
          <div className="absolute inset-0 forensic-grid-bg opacity-90" />
          <div className={`absolute top-2.5 left-2.5 h-5 w-5 border-t-2 border-l-2 ${borderCornerColor}`} />
          <div className={`absolute top-2.5 right-2.5 h-5 w-5 border-t-2 border-r-2 ${borderCornerColor}`} />
          <div className={`absolute bottom-2.5 left-2.5 h-5 w-5 border-b-2 border-l-2 ${borderCornerColor}`} />
          <div className={`absolute bottom-2.5 right-2.5 h-5 w-5 border-b-2 border-r-2 ${borderCornerColor}`} />
        </>
      )}
      <div
        className="animate-scan-sweep absolute inset-x-0 top-0 h-12"
        style={{
          background:
            tone === 'cyan'
              ? 'linear-gradient(180deg, rgba(56, 189, 248, 0.24) 0%, transparent 100%)'
              : tone === 'emerald'
              ? 'linear-gradient(180deg, rgba(16, 185, 129, 0.22) 0%, transparent 100%)'
              : 'linear-gradient(180deg, rgba(59, 130, 246, 0.26) 0%, transparent 100%)',
        }}
      >
        <div className="h-[2px] w-full shadow-[0_0_12px_rgba(56,189,248,0.8)]" style={{ background: lineGradient }} />
      </div>
    </div>
  );
};
