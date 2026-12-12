import { useCallback, useLayoutEffect, type ReactNode } from 'react';
import { Icon, Modal } from '../../components/ui';

export function SettingsCard({ title, detail, children }: { title: string; detail?: ReactNode; children: ReactNode }) {
  return <section className="settings-card">
    <header className="settings-card__header">
      <h2 className="t-h5">{title}</h2>
      {detail && <p className="t-body-sm c-secondary">{detail}</p>}
    </header>
    {children}
  </section>;
}

export function SettingsRow({ title, detail, children, className = '' }: { title: string; detail?: ReactNode; children?: ReactNode; className?: string }) {
  return <div className={`settings-row ${className}`}>
    <div className="settings-row__label">
      <p className="t-label">{title}</p>
      {detail && <div className="t-body-sm c-secondary">{detail}</div>}
    </div>
    {children}
  </div>;
}

export function SettingSwitch({ label, checked, change }: { label: string; checked: boolean; change: (checked: boolean) => void }) {
  return <input className="settings-switch" type="checkbox" role="switch" aria-label={label} checked={checked}
    onChange={(event) => change(event.currentTarget.checked)} />;
}

export function AutoSave() {
  return <p className="settings-autosave t-body-sm c-secondary"><Icon name="settingsAutosave" size={14} />Changes save automatically</p>;
}

export function SettingHelp({ children, id }: { children: ReactNode; id?: string }) {
  return <div className="settings-help t-caption c-tertiary" id={id}><Icon name="msgInfo" size={14} />{children}</div>;
}

export function SettingsDialog({ title, detail, close, children, footer, width = 480 }: {
  title: string; detail?: string; close: () => void; children: ReactNode; footer?: ReactNode; width?: number;
}) {
  useLayoutEffect(() => {
    const trigger = document.activeElement;
    return () => {
      if (trigger instanceof HTMLElement) requestAnimationFrame(() => {
        if (trigger.isConnected && !document.querySelector('.settings-dialog')) trigger.focus({ preventScroll: true });
      });
    };
  }, []);
  return <Modal open title={title} onClose={close} width={width} closeIcon="closeSecondary" className="settings-dialog">
    <div className="settings-dialog__body">
      {detail && <p className="t-body c-secondary">{detail}</p>}
      {children}
    </div>
    {footer && <div className="settings-dialog__footer">{footer}</div>}
  </Modal>;
}

export function useDialogClose<T>(setDialog: (next: T | undefined) => void) {
  return useCallback(() => setDialog(undefined), [setDialog]);
}
