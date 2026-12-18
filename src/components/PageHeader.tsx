import type { ReactNode } from 'react';

export function PageHeader({ title, lead, actions }: { title: string; lead?: string; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div className="cluster" style={{ justifyContent: 'space-between' }}>
        <h1 tabIndex={-1} data-route-heading>
          {title}
        </h1>
        {actions ? <div className="cluster">{actions}</div> : null}
      </div>
      {lead ? <p>{lead}</p> : null}
    </header>
  );
}

export function Stat({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="stat">
      <p className="stat__label">{label}</p>
      <p className="stat__value">
        {value}
        {unit ? <span className="stat__unit">{unit}</span> : null}
      </p>
    </div>
  );
}
