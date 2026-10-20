import React from 'react';
import './Skeleton.css';

/**
 * Skeleton loader component inspired by Vibe UI Kit
 * Supports variants: 'pulse' | 'shimmer' | 'glow' | 'glass'
 */
export function Skeleton({
  variant = 'shimmer',
  width,
  height,
  borderRadius,
  className = '',
  style = {},
  children,
  ...props
}) {
  const inlineStyles = {
    ...(width !== undefined ? { width } : {}),
    ...(height !== undefined ? { height } : {}),
    ...(borderRadius !== undefined ? { borderRadius } : {}),
    ...style,
  };

  const variantClass = `vibe-skeleton-${variant}`;

  return (
    <div
      className={`vibe-skeleton ${variantClass} ${className}`.trim()}
      style={inlineStyles}
      {...props}
    >
      {children}
    </div>
  );
}

export function SkeletonCircle({ size = 40, variant = 'shimmer', className = '', style = {}, ...props }) {
  return (
    <Skeleton
      variant={variant}
      width={size}
      height={size}
      className={`vibe-skeleton-circle ${className}`}
      style={style}
      {...props}
    />
  );
}

export function SkeletonLine({ height = 14, width = '100%', variant = 'shimmer', className = '', style = {}, ...props }) {
  return (
    <Skeleton
      variant={variant}
      width={width}
      height={height}
      className={`vibe-skeleton-line ${className}`}
      style={style}
      {...props}
    />
  );
}

/**
 * Pre-composed Dashboard Loading Skeleton
 */
export function DashboardSkeleton({ cards = 4, showHero = true }) {
  return (
    <div className="dashboard-skeleton-view" style={{ width: '100%', padding: '8px 0', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {showHero && (
        <div style={{
          padding: '32px',
          borderRadius: '20px',
          background: 'rgba(255, 255, 255, 0.04)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}>
          <SkeletonLine width="200px" height={16} />
          <SkeletonLine width="60%" height={28} />
          <SkeletonLine width="40%" height={14} />
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <Skeleton width="120px" height={40} borderRadius={10} />
            <Skeleton width="140px" height={40} borderRadius={10} />
          </div>
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: `repeat(auto-fit, minmax(240px, 1fr))`,
        gap: '20px'
      }}>
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="skeleton-dashboard-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <SkeletonCircle size={44} />
              <Skeleton width="60px" height={22} borderRadius={12} />
            </div>
            <SkeletonLine width="50%" height={14} />
            <SkeletonLine width="80%" height={26} />
            <SkeletonLine width="40%" height={12} />
          </div>
        ))}
      </div>

      <div style={{
        padding: '24px',
        borderRadius: '16px',
        background: 'rgba(255, 255, 255, 0.03)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <SkeletonLine width="200px" height={20} />
          <Skeleton width="100px" height={32} borderRadius={8} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <SkeletonLine width="100%" height={48} borderRadius={8} />
          <SkeletonLine width="100%" height={48} borderRadius={8} />
          <SkeletonLine width="100%" height={48} borderRadius={8} />
        </div>
      </div>
    </div>
  );
}

export default Skeleton;
