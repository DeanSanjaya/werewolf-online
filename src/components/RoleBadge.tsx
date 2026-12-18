'use client';

import { Crosshair, Eye, Shield, Skull, Users } from 'lucide-react';
import type { Role } from '@/types/game';
import { ROLE_META } from '@/lib/role-info';

export function RoleIcon({
  role,
  className = 'h-4 w-4',
}: {
  role: Role | null;
  className?: string;
}) {
  switch (role) {
    case 'werewolf':
      return <Skull className={className} />;
    case 'seer':
      return <Eye className={className} />;
    case 'doctor':
      return <Shield className={className} />;
    case 'hunter':
      return <Crosshair className={className} />;
    default:
      return <Users className={className} />;
  }
}

export function RoleBadge({ role }: { role: Role }) {
  const meta = ROLE_META[role];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
    >
      <RoleIcon role={role} className="h-3.5 w-3.5" />
      {meta.name}
    </span>
  );
}
