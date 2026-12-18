import { useMemo, useRef, useState } from 'react';
import { useAppState } from '../../app/AppState';
import { PageHeader } from '../../components/PageHeader';
import { useAnnouncer } from '../../components/Announcer';
import { MAX_IMPORT_BYTES, type ImportBundle, type ImportFailure } from '../../storage/schema';
import {
  exportFileName,
  planMerge,
  serializeExport,
  type ConflictResolution,
  type MergePlan,
} from '../../storage/transfer';
import { useI18n } from '../../i18n';

interface PreviewState {
  bundle: ImportBundle;
  resolutions: Record<string, ConflictResolution>;
}

type Feedback =
  | { kind: 'none' }
  | { kind: 'error'; failure: ImportFailure }
  | { kind: 'success'; message: string }
  | { kind: 'import-failed' };

export function DataPage() {
  const { snapshot, clock, applyImport } = useAppState();
  const { t, formatNumber } = useI18n();
  const { announce } = useAnnouncer();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [feedback, setFeedback] = useState<Feedback>({ kind: 'none' });
  const [busy, setBusy] = useState(false);

  const plan: MergePlan | null = useMemo(() => {
    if (!preview) return null;
    return planMerge(snapshot, preview.bundle, preview.resolutions);
  }, [preview, snapshot]);

  function handleExport() {
    const json = serializeExport(snapshot, clock.now());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = exportFileName(clock.now());
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setFeedback({ kind: 'success', message: t('data.exported') });
    announce(t('data.exported'));
  }

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setFeedback({ kind: 'none' });
    setPreview(null);
    try {
      if (file.size > MAX_IMPORT_BYTES) {
        setFeedback({
          kind: 'error',
          failure: { code: 'file-too-large', maxBytes: MAX_IMPORT_BYTES, actualBytes: file.size },
        });
        return;
      }
      const text = await file.text();
      const { parseImport } = await import('../../storage/schema');
      const result = parseImport(text, file.size);
      if (!result.ok) {
        setFeedback({ kind: 'error', failure: result.failure });
        announce(t('data.errorTitle'));
        return;
      }
      setPreview({ bundle: result.bundle, resolutions: {} });
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function resolve(id: string, resolution: ConflictResolution) {
    setPreview((current) =>
      current ? { ...current, resolutions: { ...current.resolutions, [id]: resolution } } : current,
    );
  }

  function resolveAll(resolution: ConflictResolution) {
    setPreview((current) => {
      if (!current || !plan) return current;
      const next: Record<string, ConflictResolution> = { ...current.resolutions };
      for (const conflict of plan.conflicts) next[conflict.id] = resolution;
      return { ...current, resolutions: next };
    });
  }

  async function handleApply() {
    if (!plan) return;
    setBusy(true);
    try {
      await applyImport(plan);
      const message = t('data.importDone', {
        added: plan.decksToAdd.length + plan.cardsToAdd.length + plan.reviewsToAdd.length,
        replaced: plan.decksToReplace.length + plan.cardsToReplace.length,
        skipped: plan.skipped.decks + plan.skipped.cards + plan.skipped.reviews,
      });
      setFeedback({ kind: 'success', message });
      announce(message);
      setPreview(null);
    } catch (error) {
      console.error('LernSprint: import failed', error);
      setFeedback({ kind: 'import-failed' });
      announce(t('data.importFailed'));
    } finally {
      setBusy(false);
    }
  }

  function failureMessage(failure: ImportFailure): string {
    switch (failure.code) {
      case 'file-too-large':
        return t('errors.fileTooLarge');
      case 'empty-file':
        return t('errors.emptyFile');
      case 'invalid-json':
        return t('errors.invalidJson');
      case 'unsupported-version':
        return t('errors.unsupportedVersion', { found: failure.found });
      case 'invalid-schema':
        return t('errors.invalidSchema');
    }
  }

  const hasAnything = plan
    ? plan.decksToAdd.length + plan.cardsToAdd.length + plan.reviewsToAdd.length +
        plan.decksToReplace.length + plan.cardsToReplace.length >
      0
    : false;

  return (
    <div className="stack">
      <PageHeader title={t('data.title')} lead={t('data.lead')} />

      {feedback.kind === 'success' ? (
        <div className="notice notice--success" role="status">
          {feedback.message}
        </div>
      ) : null}

      {feedback.kind === 'import-failed' ? (
        <div className="notice notice--error" role="alert">
          <p className="notice__title">{t('data.importFailed')}</p>
          <p>{t('errors.importFailed')}</p>
        </div>
      ) : null}

      {feedback.kind === 'error' ? (
        <div className="notice notice--error" role="alert">
          <p className="notice__title">{t('data.errorTitle')}</p>
          <p>{failureMessage(feedback.failure)}</p>
          {feedback.failure.code === 'invalid-schema' ? (
            <ul>
              {feedback.failure.issues.map((issue) => (
                <li key={`${issue.path}-${issue.message}`} className="mono">
                  {t('errors.issueLine', { path: issue.path || '—', message: issue.message })}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <section className="card">
        <h2>{t('data.exportTitle')}</h2>
        <p className="muted">{t('data.exportBody')}</p>
        <button type="button" className="button" onClick={handleExport}>
          {t('data.exportButton')}
        </button>
      </section>

      <section className="card">
        <h2>{t('data.importTitle')}</h2>
        <p className="muted">{t('data.importBody')}</p>
        <div className="field">
          <label htmlFor="import-file">{t('data.fileInput')}</label>
          <input
            id="import-file"
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(event) => void handleFile(event)}
            disabled={busy}
            aria-describedby="import-file-hint"
          />
          <p className="field__hint" id="import-file-hint">
            {t('data.chooseFile')} · max. 5 MB
          </p>
        </div>
      </section>

      {preview && plan ? (
        <section className="card" aria-labelledby="import-preview-title">
          <h2 id="import-preview-title">{t('data.previewTitle')}</h2>
          <p>
            {t('data.fileSummary', {
              decks: formatNumber(preview.bundle.decks.length),
              cards: formatNumber(preview.bundle.cards.length),
              reviews: formatNumber(preview.bundle.reviews.length),
            })}
          </p>
          <ul>
            <li>
              {t('data.added', {
                count: plan.decksToAdd.length + plan.cardsToAdd.length + plan.reviewsToAdd.length,
              })}
            </li>
            <li>{t('data.replaced', { count: plan.decksToReplace.length + plan.cardsToReplace.length })}</li>
            <li>
              {t('data.skipped', {
                count: plan.skipped.decks + plan.skipped.cards + plan.skipped.reviews,
              })}
            </li>
          </ul>

          {plan.conflicts.length > 0 ? (
            <div className="stack">
              <h3>{t('data.conflictsTitle', { count: plan.conflicts.length })}</h3>
              <p className="muted small">{t('data.conflictsBody')}</p>
              <div className="button-group">
                <button type="button" className="button button--ghost" onClick={() => resolveAll('keep-local')}>
                  {t('data.resolveAllLocal')}
                </button>
                <button type="button" className="button button--ghost" onClick={() => resolveAll('use-imported')}>
                  {t('data.resolveAllImported')}
                </button>
              </div>
              <ul className="conflict-list">
                {plan.conflicts.map((conflict) => (
                  <li className="conflict-item" key={conflict.id}>
                    <p className="card-row__front">
                      {conflict.kind === 'deck' ? t('nav.decks') : t('common.cards')}: {conflict.label}
                    </p>
                    <p className="muted small mono">{conflict.id}</p>
                    <p className="muted small">
                      {t('data.conflictFields', { fields: conflict.differences.join(', ') })}
                    </p>
                    <fieldset className="radio-group">
                      <legend className="visually-hidden">
                        {t('data.conflictsTitle', { count: plan.conflicts.length })}
                      </legend>
                      <div className="radio-row">
                        <input
                          id={`keep-${conflict.id}`}
                          type="radio"
                          name={`conflict-${conflict.id}`}
                          checked={preview.resolutions[conflict.id] === 'keep-local'}
                          onChange={() => resolve(conflict.id, 'keep-local')}
                        />
                        <label htmlFor={`keep-${conflict.id}`}>{t('data.keepLocal')}</label>
                      </div>
                      <div className="radio-row">
                        <input
                          id={`use-${conflict.id}`}
                          type="radio"
                          name={`conflict-${conflict.id}`}
                          checked={preview.resolutions[conflict.id] === 'use-imported'}
                          onChange={() => resolve(conflict.id, 'use-imported')}
                        />
                        <label htmlFor={`use-${conflict.id}`}>{t('data.useImported')}</label>
                      </div>
                    </fieldset>
                  </li>
                ))}
              </ul>
              {plan.unresolvedConflictIds.length > 0 ? (
                <p className="error-text" role="status">
                  {t('data.unresolved', { count: plan.unresolvedConflictIds.length })}
                </p>
              ) : null}
            </div>
          ) : null}

          {!hasAnything ? <p className="muted">{t('data.nothingToImport')}</p> : null}

          <div className="button-group" style={{ marginTop: 'var(--space-4)' }}>
            <button
              type="button"
              className="button"
              onClick={() => void handleApply()}
              disabled={busy || plan.unresolvedConflictIds.length > 0 || !hasAnything}
            >
              {t('data.applyImport')}
            </button>
            <button type="button" className="button button--ghost" onClick={() => setPreview(null)}>
              {t('common.cancel')}
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
