import { useState, useEffect } from 'react';
import { WifiOff, RefreshCw, Server, AlertTriangle } from 'lucide-react';

export default function ConnectionError({ message }) {
  const [dismissed, setDismissed] = useState(false);
  const [visible, setVisible] = useState(!!message);

  useEffect(() => {
    if (message) {
      setVisible(true);
      setDismissed(false);
    }
  }, [message]);

  if (!visible || dismissed) return null;

  const handleRetry = () => {
    window.location.reload();
  };

  const icon = message?.includes('backend') ? Server : WifiOff;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm animate-slide-up">
      <div className="bg-red-900/95 backdrop-blur-xl border border-red-500/30 rounded-2xl p-4 shadow-2xl shadow-red-500/10">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center">
            {icon === Server ? (
              <Server size={20} className="text-red-400" />
            ) : (
              <WifiOff size={20} className="text-red-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-red-200">Connection Error</p>
            <p className="text-xs text-red-300/70 mt-1 leading-relaxed">
              {message || 'Cannot connect to the server. Please ensure the application is running.'}
            </p>
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-red-500/20 hover:bg-red-500/30 border border-red-500/20 rounded-lg transition-colors"
              >
                <RefreshCw size={14} />
                Retry
              </button>
              <button
                onClick={() => setDismissed(true)}
                className="text-xs text-red-300/50 hover:text-red-300/80 transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
          <button
            onClick={() => setDismissed(true)}
            className="flex-shrink-0 w-6 h-6 rounded-full hover:bg-red-500/10 flex items-center justify-center text-red-300/50 hover:text-red-300 transition-colors"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}

export function ConnectionBanner({ message, onRetry }) {
  if (!message) return null;

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4">
      <div className="w-20 h-20 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-6">
        <AlertTriangle size={40} className="text-red-400" />
      </div>
      <h2 className="text-xl font-bold text-slate-200 mb-2">Unable to Connect</h2>
      <p className="text-sm text-slate-400 text-center max-w-md mb-6">
        {message || 'The application server is not responding. Please check your connection and try again.'}
      </p>
      <button
        onClick={onRetry || (() => window.location.reload())}
        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-lg shadow-blue-500/20"
      >
        <RefreshCw size={16} />
        Retry Connection
      </button>
    </div>
  );
}