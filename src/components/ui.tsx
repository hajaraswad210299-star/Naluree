import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { icons, type IconName } from '../lib/assets';
import './ui.css';

/* ---------- Icon ---------- */

export function Icon({ name, size = 16, className }: { name: IconName; size?: number; className?: string }) {
  return <img src={icons[name]} width={size} height={size} alt="" aria-hidden className={className} />;
}

/* ---------- Layered card (Card / Layered in the kit) ---------- */

export function LayeredCard({
  title,
  footer,
  children,
  radius = 'md',
  className = '',
}: {
  title?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  radius?: 'md' | 'lg';
  className?: string;
}) {
  return (
    <section className={`layered layered--${radius} ${className}`}>
      <div className="layered__inner">
        {title && <h2 className="t-h5 layered__title">{title}</h2>}
        {children}
      </div>
      {footer && <div className="layered__footer">{footer}</div>}
    </section>
  );
}

export function Divider() {
  return <div className="divider" role="presentation" />;
}

export function DeltaBadge({ children }: { children: ReactNode }) {
  return (
    <span className="delta">
      <Icon name="arrowUpSuccess" size={12} />
      <span className="t-caption">{children}</span>
    </span>
  );
}

/* ---------- Toasts ---------- */

type Toast = { id: number; message: string };
const ToastContext = createContext<(message: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((message: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      {createPortal(
        <div className="toasts" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className="toast t-label">
              {t.message}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* ---------- Modal ---------- */

export function Modal({
  open,
  onClose,
  title,
  closeIcon,
  children,
  width = 480,
  className = '',
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  closeIcon?: IconName;
  children: ReactNode;
  width?: number;
  className?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      const panel = panelRef.current;
      if (event.key !== 'Tab' || !panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(
        'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]',
      )).filter((element) => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length);
      const first = focusable[0];
      const last = focusable.at(-1);
      const active = document.activeElement;
      if (!first || !last) {
        event.preventDefault();
      } else if (event.shiftKey ? active === first || active === panel || !panel.contains(active) : active === last || !panel.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    panelRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        ref={panelRef}
        className={`modal ${className}`}
        style={{ width }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="modal__header">
            <h2 id={titleId} className="t-h5">{title}</h2>
            <button className="modal__close" onClick={onClose} aria-label="Close">
              {closeIcon ? <Icon name={closeIcon} /> : '×'}
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Click outside ---------- */

export function useClickOutside<T extends HTMLElement>(open: boolean, onClose: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);
  return ref;
}

/* ---------- Dropdown menu ---------- */

export type MenuItem = {
  label: string;
  onSelect: () => void;
  checked?: boolean;
  danger?: boolean;
};

export function Dropdown({
  renderTrigger,
  items,
  align = 'left',
  label,
  fitTrigger = false,
}: {
  renderTrigger: (props: { onClick: () => void; 'aria-expanded': boolean; 'aria-haspopup': 'menu'; 'aria-controls'?: string }) => ReactNode;
  items: MenuItem[];
  align?: 'left' | 'right';
  label?: string;
  fitTrigger?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const focusLast = useRef(false);
  const menuId = useId();
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number; up: boolean; width?: number; maxHeight: number } | null>(null);
  const close = useCallback(() => setOpen(false), []);
  const focusTrigger = () => anchorRef.current?.querySelector('button')?.focus({ preventScroll: true });
  const menuButtons = () => [...(menuRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
  const placed = pos !== null;

  // The menu is portalled to <body> so cards with overflow: hidden cannot clip it.
  // Position it from the trigger, and open upward when there is no room below.
  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const place = () => {
      const a = anchorRef.current?.getBoundingClientRect();
      if (!a) return;
      const menuH = menuRef.current?.scrollHeight ?? 0;
      const roomBelow = window.innerHeight - a.bottom - 14;
      const roomAbove = a.top - 14;
      const up = menuH > roomBelow && roomAbove > roomBelow;
      const maxHeight = Math.max(0, up ? roomAbove : roomBelow);
      setPos({
        top: up ? a.top - 6 - Math.min(menuH, maxHeight) : a.bottom + 6,
        ...(align === 'right' ? { right: window.innerWidth - a.right } : { left: a.left }),
        up,
        maxHeight,
        width: fitTrigger ? a.width : undefined,
      });
    };
    place();
    // Measure again once the menu has rendered and has a height.
    const id = requestAnimationFrame(place);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', place, true);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, align, close, fitTrigger]);

  useLayoutEffect(() => {
    if (!open || !placed) return;
    const buttons = menuButtons();
    const checked = buttons.find((button) => button.getAttribute('aria-checked') === 'true');
    (checked ?? (focusLast.current ? buttons.at(-1) : buttons[0]))?.focus();
  }, [open, placed]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!anchorRef.current?.contains(t) && !menuRef.current?.contains(t)) close();
    };
    document.addEventListener('mousedown', onDown, true);
    return () => {
      document.removeEventListener('mousedown', onDown, true);
    };
  }, [open, close]);

  const onMenuKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const { key } = event;
    if ((key === 'Enter' || key === ' ') && event.target instanceof HTMLButtonElement) {
      event.preventDefault();
      event.stopPropagation();
      event.target.click();
      return;
    }
    if (key === 'Escape' || key === 'Tab') {
      if (key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
      }
      close();
      focusTrigger();
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
    event.preventDefault();
    event.stopPropagation();
    const buttons = menuButtons();
    if (!buttons.length) return;
    const current = buttons.findIndex((button) => button === document.activeElement);
    if (key === 'Home') buttons[0].focus();
    else if (key === 'End') buttons.at(-1)?.focus();
    else buttons[(current + (key === 'ArrowDown' ? 1 : buttons.length - 1)) % buttons.length].focus();
  };

  return (
    <div className="dropdown" ref={anchorRef} onKeyDown={(event) => {
      if (open || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
      event.preventDefault();
      focusLast.current = event.key === 'ArrowUp';
      setOpen(true);
    }}>
      {renderTrigger({
        onClick: () => { focusLast.current = false; setOpen((o) => !o); },
        'aria-expanded': open,
        'aria-haspopup': 'menu',
        'aria-controls': open ? menuId : undefined,
      })}
      {open &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            className={`dropdown__menu ${pos?.up ? 'dropdown__menu--up' : ''}`}
            role="menu"
            aria-label={label}
            style={{ top: pos?.top ?? -9999, left: pos?.left, right: pos?.right, width: pos?.width, maxHeight: pos?.maxHeight, visibility: pos ? undefined : 'hidden' }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={onMenuKey}
          >
            {items.map((item) => (
              <button
                type="button"
                tabIndex={-1}
                key={item.label}
                role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
                aria-checked={item.checked}
                className={`dropdown__item t-body ${item.danger ? 'is-danger' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                  item.onSelect();
                  focusTrigger();
                }}
              >
                <span className="dropdown__check">{item.checked ? '✓' : ''}</span>
                {item.label}
              </button>
            ))}
          </div>,
          anchorRef.current?.closest('.modal') ?? document.body,
        )}
    </div>
  );
}

export function DropdownField<T extends string | number>({ id, label, value, options, onChange, placeholder, describedBy, disabled }: {
  id: string;
  label: string;
  value?: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  placeholder?: string;
  describedBy?: string;
  disabled?: boolean;
}) {
  const selected = options.find((option) => option.value === value);
  return (
    <Dropdown
      label={label}
      fitTrigger
      items={options.map((option) => ({
        label: option.label,
        checked: option.value === value,
        onSelect: () => onChange(option.value),
      }))}
      renderTrigger={(props) => (
        <button {...props} id={id} type="button" className="dropdown-field t-body" disabled={disabled}
          aria-label={`${label}: ${selected?.label ?? placeholder ?? ''}`} aria-describedby={describedBy}>
          <span className={`truncate ${selected ? '' : 'c-tertiary'}`}>{selected?.label ?? placeholder}</span>
          <Icon name="chevronDown" />
        </button>
      )}
    />
  );
}
