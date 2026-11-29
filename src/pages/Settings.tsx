import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProfileForm } from './ProfileForm';
import { addInsight } from '../engine/progress';
import type { AppData } from '../lib/types';
import { today } from '../lib/util';
import { useApp, useReady, useUI, useUpdate } from '../store/useApp';

export default function Settings() {
  const S = useReady(), update = useUpdate(), { replace, reset } = useApp(), toast = useUI((s) => s.showToast), nav = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const [importText, setImportText] = useState('');

  const copy = async () => {
    try { await navigator.clipboard.writeText(JSON.stringify(S, null, 1)); toast('Copied to clipboard'); }
    catch { toast('Copy was blocked by the browser'); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `fitcoach-backup-${today()}.json` });
    a.click();
    URL.revokeObjectURL(url);
  };
  const doImport = () => {
    try {
      const data = JSON.parse(importText) as AppData;
      if (data?.v !== 1 || !data.profile || !Array.isArray(data.logs)) throw new Error();
      replace(data);
      setImportText('');
      toast('Data imported');
    } catch { toast("That doesn't look like a FitCoach backup"); }
  };

  return (
    <div className="sec">
      <h1 className="page">Profile and settings</h1>
      <ProfileForm
        initial={S.profile}
        wizard={false}
        onSave={(p) => {
          update((S) => {
            if (Math.abs(S.profile.kg - p.kg) > 0.05) { S.weights = S.weights.filter((w) => w.d !== today()); S.weights.push({ d: today(), kg: p.kg }); }
            S.profile = p;
          });
          toast('Profile saved — your plan has been updated.');
        }}
      />
      <div className="card gap-top">
        <h3>Your data</h3>
        <p className="mut small">Saved on this device. {S.logs.length} workouts and {S.weights.length} weigh-ins stored. Back up regularly or before switching phones.</p>
        <div className="row">
          <button className="btn sm ghost" onClick={download}>Download backup</button>
          <button className="btn sm ghost" onClick={copy}>Copy as JSON</button>
          <button className="btn sm ghost" onClick={() => setConfirm(true)}>Delete all my data</button>
        </div>
        {confirm && (
          <div className="gap-top">
            <p><b>Delete every workout, weigh-in and setting?</b> This cannot be undone.</p>
            <div className="row">
              <button className="btn sm" onClick={() => { reset(); nav('/'); }}>Yes, delete everything</button>
              <button className="link" onClick={() => setConfirm(false)}>Cancel</button>
            </div>
          </div>
        )}
        <details className="gap-top">
          <summary>Restore from a backup</summary>
          <label>Paste backup JSON<textarea value={importText} onChange={(e) => setImportText(e.target.value)} /></label>
          <button className="btn sm" onClick={doImport} disabled={!importText.trim()}>Restore</button>
        </details>
      </div>
    </div>
  );
}

/** First run: the onboarding wizard. */
export function Onboarding() {
  const update = useApp((s) => s.update), toast = useUI((s) => s.showToast);
  return (
    <>
      <section className="onb">
        <h1>FitCoach <span className="accent">AI</span></h1>
        <p>Your personal trainer, nutrition coach and progress tracker. Answer five short questions and get today's workout and meal plan, built around you.</p>
      </section>
      <div className="sec">
        <ProfileForm
          initial={null}
          wizard
          onSave={(p) => {
            update((S) => {
              S.profile = p;
              S.weights = [{ d: today(), kg: p.kg }];
              addInsight(S as AppData & { profile: typeof p }, 'Your first plan is ready. It adapts as you log workouts, check in and weigh yourself.');
            });
            toast('Welcome to FitCoach!');
          }}
        />
      </div>
    </>
  );
}
