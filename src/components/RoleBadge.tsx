'use client';

import type { Role } from '@/types/game';
import { ROLE_META } from '@/lib/role-info';
import { RoleLogo } from '@/components/RoleLogo';

export function RoleIcon({
  role,
  size = 24,
  className = '',
}: {
  role: Role | null;
  size?: number;
  className?: string;
}) {
  return <RoleLogo role={role} size={size} className={className} />;
}

export function RoleBadge({ role }: { role: Role }) {
  const meta = ROLE_META[role];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-1 pr-2.5 text-xs font-semibold ${meta.badgeClass}`}
    >
      <RoleLogo role={role} size={18} />
      {meta.name}
    </span>
  );
}
