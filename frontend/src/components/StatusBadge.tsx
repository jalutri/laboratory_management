import { getStatusColor, formatStatus } from '@/utils/helpers';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(status)} ${className || ''}`}>
      {formatStatus(status)}
    </span>
  );
}

export default StatusBadge;
