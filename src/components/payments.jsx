import { useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { checkFile, MAX_IMAGE_MB } from '../lib/cloudinary.js';
import { courseImage } from '../data/courses.js';
import { useLang } from '../i18n/LangContext.jsx';
import Icon from './Icon.jsx';

const isPdf = (slip) => slip.type === 'application/pdf';

// Small coloured label: waiting, approved or rejected.
export function PayStatus({ status }) {
  const { t } = useLang();
  const text = { pending: 'Waiting for review', approved: 'Approved', rejected: 'Rejected' }[status];
  return <span className={`pst pst--${status}`}>{t(text)}</span>;
}

// Thumbnail of a slip: the picture itself, or a PDF badge.
export function SlipThumb({ slip }) {
  return isPdf(slip) ? <span className="slip-pdf">PDF</span> : <img src={slip.url} alt="" />;
}

// Big view of a slip, for the admin.
export function SlipModal({ slip }) {
  return (
    <div className="slip-view">
      {isPdf(slip) ? <iframe src={slip.url} title={slip.name} /> : <img src={slip.url} alt={slip.name} />}
      <a className="btn alt" href={slip.url} download={slip.name}>{slip.name}</a>
    </div>
  );
}

// Side panel: the student picks a course, adds the slip and sends it to the admin.
export function PaymentDrawer({ courseId }) {
  const { courses, student, myPayments, submitPayment, closeModal } = useApp();
  const { t } = useLang();
  const waiting = myPayments.filter((p) => p.status === 'pending').map((p) => p.courseId);
  const open = courses.filter((c) => !student.access.includes(c.id));
  const [picked, setPicked] = useState(open.some((c) => c.id === courseId && !waiting.includes(c.id)) ? courseId : null);
  const [slip, setSlip] = useState(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(null); // 0-100 while uploading
  const busy = progress !== null;
  const ready = picked != null && slip && !busy;

  const pickSlip = (file) => {
    if (!file) return;
    const problem = checkFile(file, 'image');
    setError(problem ?? '');
    if (problem) return;
    if (slip) URL.revokeObjectURL(slip.url);
    setSlip({ raw: file, url: URL.createObjectURL(file), name: file.name, type: file.type, size: file.size });
  };
  const onSubmit = async (event) => {
    event.preventDefault();
    if (!ready) return;
    const form = new FormData(event.currentTarget);
    setProgress(0);
    const ok = await submitPayment(picked, { file: slip.raw, amount: form.get('amount').trim(), reference: form.get('reference').trim(), onProgress: setProgress });
    if (ok) closeModal();
    else setProgress(null);
  };

  return (
    <form className="dw" onSubmit={onSubmit}>
      <header className="dw__head">
        <h2>{t('Upload payment slip')}</h2>
        <p>{t('Pick the course you paid for and add a photo of the slip.')}</p>
      </header>

      <fieldset className="dw__body" disabled={busy}>
        <section className="dw__step">
          <h3><i>1</i>{t('Course')}</h3>
          {open.length === 0 ? (
            <p className="dw__note">{t('You already have every course.')}</p>
          ) : (
            <div className="ap pay-list" role="radiogroup" aria-label={t('Course')}>
              {open.map((c) => {
                const isWaiting = waiting.includes(c.id);
                return (
                  <label className={`ap__course${isWaiting ? ' is-off' : ''}`} key={c.id}>
                    <input type="radio" name="course" checked={picked === c.id} disabled={isWaiting} onChange={() => setPicked(c.id)} />
                    <img src={courseImage(c)} alt="" />
                    <span><b>{t(c.title)}</b><small>{isWaiting ? t('Slip already sent') : `${t(c.category)} · ${t(c.level)}`}</small></span>
                  </label>
                );
              })}
            </div>
          )}
        </section>

        <section className="dw__step">
          <h3><i>2</i>{t('Payment slip')}</h3>
          {slip ? (
            <div className="up up--done">
              {isPdf(slip) ? <span className="up__pdf"><Icon name="upload" />PDF</span> : <img src={slip.url} alt="" />}
              <div className="up__bar">
                <span>{slip.name}</span>
                <label className="up__change">{t('Change')}<input type="file" accept="image/*,application/pdf" onChange={(e) => pickSlip(e.target.files[0])} /></label>
              </div>
            </div>
          ) : (
            <label className="up">
              <input type="file" accept="image/*,application/pdf" onChange={(e) => pickSlip(e.target.files[0])} />
              <span className="up__icon"><Icon name="upload" /></span>
              <b>{t('Choose the slip')}</b>
              <small>{t('Photo (JPG, PNG) or PDF')} · {t('up to {n} MB', { n: MAX_IMAGE_MB })}</small>
            </label>
          )}
          {error && <p className="up__err" role="alert">{t(error, { n: MAX_IMAGE_MB })}</p>}
        </section>

        <section className="dw__step">
          <h3><i>3</i>{t('Details (optional)')}</h3>
          <div className="dw__row">
            <label>{t('Amount (Rs.)')}<input name="amount" inputMode="decimal" placeholder="5000" /></label>
            <label>{t('Reference no.')}<input name="reference" autoComplete="off" /></label>
          </div>
          <p className="dw__note">{t('The admin checks the slip and opens the course in your dashboard.')}</p>
        </section>
      </fieldset>

      <footer className="dw__foot">
        {busy ? (
          <div className="upl-list">
            <div className="upl" role="progressbar" aria-label={t('Uploading slip')} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <span>{t('Uploading slip')}</span><b>{progress}%</b><i><i style={{ width: `${progress}%` }} /></i>
            </div>
          </div>
        ) : (
          !ready && <small>{t('Pick a course and add the slip to send it.')}</small>
        )}
        <div>
          <button type="button" className="btn alt" onClick={closeModal} disabled={busy}>{t('Cancel')}</button>
          <button className="btn" disabled={!ready}>{t(busy ? 'Sending...' : 'Send slip')}</button>
        </div>
      </footer>
    </form>
  );
}
