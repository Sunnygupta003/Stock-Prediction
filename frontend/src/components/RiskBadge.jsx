/**
 * NeuroGuard — Risk Badge Component
 */

import React from 'react';
import { ShieldCheck, AlertTriangle, AlertOctagon } from 'lucide-react';

export default function RiskBadge({ category, size = 'normal' }) {
  let badgeClass = 'badge-emerald';
  let Icon = ShieldCheck;
  let text = 'Lower Predicted Risk';

  if (category?.toLowerCase().includes('high')) {
    badgeClass = 'badge-rose';
    Icon = AlertOctagon;
    text = 'Higher Predicted Risk';
  } else if (category?.toLowerCase().includes('mod')) {
    badgeClass = 'badge-amber';
    Icon = AlertTriangle;
    text = 'Moderate Predicted Risk';
  }

  const padding = size === 'large' ? '0.45rem 1.1rem' : '0.3rem 0.8rem';
  const fontSize = size === 'large' ? '0.875rem' : '0.75rem';

  return (
    <span className={`badge ${badgeClass}`} style={{ padding, fontSize }}>
      <Icon size={size === 'large' ? 18 : 14} />
      {text}
    </span>
  );
}
