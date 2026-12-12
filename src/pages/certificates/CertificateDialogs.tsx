import { useCallback, useState } from 'react';
import { DropdownField, Icon, Modal, useToast } from '../../components/ui';
import { certificateLinkedInUrl, type Certificate } from '../../data/certificates';
import type { Format, Paper } from './exportCertificate';

export function ShareCertificate({ certificate, copied, copy, enabled, setEnabled, close }: {
  certificate: Certificate; copied: boolean; copy: () => void; enabled: boolean; setEnabled: (enabled: boolean) => void; close: () => void;
}) {
  const link = new URL(`/c/${certificate.id}`, location.origin).href;
  const linkedin = certificateLinkedInUrl(certificate, enabled ? link : undefined);
  const mail = `mailto:?subject=${encodeURIComponent(certificate.course.title + ' certificate')}&body=${encodeURIComponent(link)}`;

  return (
    <Modal open onClose={close} title={<span className="t-h4">Share certificate</span>} width={560} className="progress-goal-modal">
      <div className="progress-goal-modal__body">
        <p className="t-body c-secondary">{copied ? 'Your link is copied. Paste it anywhere, or share it below.' : 'Copy the certificate link, or share it below.'}</p>
        <div className="cert-form-field">
          <label className="t-label" htmlFor="certificate-link">Share link</label>
          <div className="cert-copy">
            <div className={`cert-copy__input ${copied ? 'is-copied' : ''}`}>
              <Icon name="certLink" />
              <input id="certificate-link" className="t-body" value={link} readOnly onFocus={(event) => event.currentTarget.select()} />
            </div>
            <button type="button" className="btn t-button" onClick={copy} disabled={!enabled}>
              {copied && <Icon name="certCheck" />} {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
          {copied && <p className="cert-copy__feedback t-body-sm c-success" role="status"><Icon name="certCopied" size={14} /> Copied to clipboard</p>}
        </div>
        <label className="progress-goal-switch cert-switch">
          <span><span className="t-label">Public certificate page</span><span className="t-caption c-tertiary">Anyone with the link sees your name, course and date. Scores stay private.</span></span>
          <input type="checkbox" role="switch" checked={enabled} onChange={(event) => setEnabled(event.currentTarget.checked)} />
        </label>
        <div className="cert-form-field">
          <p className="t-label">Share to</p>
          <div className="cert-share-options">
            <a href={linkedin} target="_blank" rel="noreferrer" className="btn t-button"><Icon name="certLinkedin" /> Add to LinkedIn</a>
            {enabled ? <a href={mail} className="btn t-button"><Icon name="certEmail" /> Email</a> : <button className="btn t-button" disabled><Icon name="certEmail" /> Email</button>}
          </div>
        </div>
      </div>
      <footer className="progress-goal-modal__footer"><button className="btn btn--primary t-button" onClick={close}>Done</button></footer>
    </Modal>
  );
}

export function DownloadCertificate({ certificate, close }: { certificate: Certificate; close: () => void }) {
  const [format, setFormat] = useState<Format>('pdf');
  const [paper, setPaper] = useState<Paper>('a4');
  const [addQr, setAddQr] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const dismiss = useCallback(() => { if (!pending) close(); }, [close, pending]);

  return (
    <Modal open title={<span className="t-h4">Download certificate</span>} onClose={dismiss} width={560} className="progress-goal-modal">
      <form onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setError('');
        try {
          const url = new URL('/verify', location.origin);
          url.searchParams.set('id', certificate.id);
          const { downloadCertificate } = await import('./exportCertificate');
          await downloadCertificate(certificate, format, paper, addQr ? url.href : null);
          toast('Certificate downloaded');
          close();
        } catch {
          setError('The certificate could not be downloaded. Try again.');
        } finally {
          setPending(false);
        }
      }}>
        <div className="progress-goal-modal__body">
          <p className="t-body c-secondary">{certificate.course.title} · {certificate.id}</p>
          <fieldset>
            <legend className="t-label">Format</legend>
            <div className="progress-goal-options cert-format">
              {(['pdf', 'png'] as const).map((choice) => (
                <label className="t-label-sm" key={choice}>
                  <input type="radio" name="certificate-format" value={choice} checked={choice === format} onChange={() => setFormat(choice)} disabled={pending} />
                  <span>{choice === 'pdf' ? 'PDF' : 'PNG image'}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="progress-goal-field">
            <label className="t-label" htmlFor="cert-paper">Paper size</label>
            <DropdownField id="cert-paper" label="Paper size" value={paper} onChange={setPaper} disabled={pending}
              options={[{ value: 'a4', label: 'A4 · landscape' }, { value: 'letter', label: 'US Letter · landscape' }]} />
          </div>
          <label className="progress-goal-switch cert-switch">
            <span><span className="t-label">Add verification QR code</span><span className="t-caption c-tertiary">Links to the verification page with your certificate ID</span></span>
            <input type="checkbox" role="switch" checked={addQr} onChange={(event) => setAddQr(event.currentTarget.checked)} disabled={pending} />
          </label>
          <div className="cert-file">
            <span className="cert-file__icon"><Icon name="certPdf" /></span>
            <span><span className="t-label">{certificate.id}.{format}</span><span className="t-caption c-tertiary">{format === 'pdf' ? '1 page' : 'Landscape image'}</span></span>
          </div>
          {error && <p className="t-body-sm c-error" role="alert">{error}</p>}
        </div>
        <footer className="progress-goal-modal__footer">
          <button type="button" className="btn t-button" onClick={close} disabled={pending}>Cancel</button>
          <button type="submit" className="btn btn--primary t-button" disabled={pending}>
            <Icon name="certDownloadWhite" /> {pending ? 'Preparing…' : format === 'pdf' ? 'Download PDF' : 'Download PNG'}
          </button>
        </footer>
      </form>
    </Modal>
  );
}

