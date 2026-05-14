import { useApp } from '../hooks/useApp';

export default function Notifications() {
  const { notifications } = useApp();
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
      {notifications.map(n => (
        <div
          key={n.id}
          className={`px-4 py-3 rounded border text-sm font-mono backdrop-blur-sm animate-slideIn
            ${n.type === 'error'
              ? 'bg-red-950/90 border-red-500 text-red-300'
              : n.type === 'warn'
              ? 'bg-yellow-950/90 border-yellow-500 text-yellow-300'
              : 'bg-emerald-950/90 border-emerald-500 text-emerald-300'
            }`}
        >
          <span className="mr-2">{n.type === 'error' ? '✗' : n.type === 'warn' ? '⚠' : '✓'}</span>
          {n.msg}
        </div>
      ))}
    </div>
  );
}