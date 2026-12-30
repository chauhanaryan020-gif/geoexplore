import { AlertTriangle, Compass, LocateFixed, MapPin, ShieldAlert, Wifi, X } from 'lucide-react';

export default function LocationAlertModal({
  alert,
  busy,
  onRetryGps,
  onUseApproxLocation,
  onUseDemoHub,
  onClose,
}) {
  if (!alert) return null;

  const isDenied = alert.code === 'PERMISSION_DENIED' || alert.code === 'INSECURE_CONTEXT';

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="loc-alert-title">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className={`location-alert-icon ${isDenied ? 'danger' : 'warn'}`}>
              {isDenied ? <ShieldAlert size={20} /> : <AlertTriangle size={20} />}
            </div>
            <div>
              <h3 id="loc-alert-title" style={{ margin: 0, fontSize: '1.02rem' }}>
                {alert.title}
              </h3>
              <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 2 }}>
                Error Code: {alert.code}
              </div>
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label="Close location alert">
            <X size={15} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: '0.86rem', color: '#334155', lineHeight: 1.5 }}>
          {alert.message}
        </p>

        {alert.hint && (
          <div className="location-hint-box">
            <strong>How to fix:</strong> {alert.hint}
          </div>
        )}

        {alert.debugInfo && (
          <div className="location-debug-box">
            {alert.debugInfo}
          </div>
        )}

        <div className="location-alert-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onRetryGps}
            disabled={busy}
          >
            <LocateFixed size={15} /> Retry Live GPS
          </button>

          <button
            type="button"
            className="btn"
            onClick={onUseApproxLocation}
            disabled={busy}
          >
            <Wifi size={15} /> {busy ? 'Locating...' : 'Use Approximate Location'}
          </button>

          <button
            type="button"
            className="btn"
            onClick={onUseDemoHub}
            disabled={busy}
          >
            <Compass size={15} /> Use Demo Hub (Bengaluru)
          </button>

          <button
            type="button"
            className="btn"
            onClick={onClose}
          >
            <MapPin size={15} /> Pick Pin on Map
          </button>
        </div>
      </div>
    </div>
  );
}
