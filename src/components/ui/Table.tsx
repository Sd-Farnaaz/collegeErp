import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { EmptyState } from './LayoutPrimitives';

export function TableWrapper({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('w-full overflow-x-auto rounded-lg border border-border bg-surface', className)}>
      <table className="w-full text-left border-collapse min-w-[640px]">{children}</table>
    </div>
  );
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted bg-ivory border-b border-border whitespace-nowrap',
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <td className={cn('px-4 py-3 text-[13px] text-ink border-b border-border/70 align-middle', className)}>
      {children}
    </td>
  );
}

export function TableEmpty({
  colSpan,
  title = 'No matching records',
  description = 'Try adjusting your search query or filters.',
}: {
  colSpan: number;
  title?: string;
  description?: string;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-4">
        <EmptyState title={title} description={description} />
      </td>
    </tr>
  );
}
