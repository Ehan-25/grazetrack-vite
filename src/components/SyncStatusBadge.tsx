
import { useEffect, useState } from 'react';
import { isOnline, onSyncStatusChange, retrySync } from '@/lib/sync';
import type { SyncStatus } from '@/lib/sync';

const LABEL: Record<SyncStatus, string> = {
  offline: 'Offline · saved here',
  synced: 'Synced',
  syncing: 'Syncing…',
  pending: 'Sync pending',
  error: 'Sync error',
  'no-account': 'Local only · sign in to sync',
  'auth-expired': 'Session expired · sign in again',
};

interface SyncStatusBadgeViewProps {
  status: SyncStatus;
  online: boolean;
  onRetry: () => void;
}

export function SyncStatusBadgeView({ status, online, onRetry }: SyncStatusBadgeViewProps) {
  return (
    <div className="workspace-sync-status">
      <span className={`sync-status sync-status-${status}`} role="status" aria-atomic="true" title={LABEL[status]}>
        {LABEL[status]}
      </span>
      {status === 'error' && online && (
        <button type="button" className="sync-status-retry" onClick={onRetry}>Try again</button>
      )}
    </div>
  );
}

export default function SyncStatusBadge() {
  const [status, setStatus] = useState<SyncStatus>('offline');
  const [online, setOnline] = useState(isOnline);

  useEffect(() => {
    const unsubscribe = onSyncStatusChange(setStatus);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateOnline = () => setOnline(isOnline());
    window.addEventListener('online', updateOnline);
    window.addEventListener('offline', updateOnline);
    return () => {
      window.removeEventListener('online', updateOnline);
      window.removeEventListener('offline', updateOnline);
    };
  }, []);

  return <SyncStatusBadgeView status={status} online={online} onRetry={() => { void retrySync(); }} />;
}
