import { useState } from 'react';
import { Save, RotateCcw, Gem } from 'lucide-react';
import { useStore } from '../store-context';
import { PageHead, Field, Toggle, Confirm } from '../components/ui';
import { initials } from '../utils';

export default function Settings() {
  const { state, set, setPref, reset, toast } = useStore();
  const [p, setP] = useState(state.profile);
  const [errors, setErrors] = useState({});
  const [confirmReset, setConfirmReset] = useState(false);
  const dirty = JSON.stringify(p) !== JSON.stringify(state.profile);
  const prefs = state.prefs;

  const saveProfile = (e) => {
    e.preventDefault();
    const err = {};
    if (p.name.trim().length < 2) err.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(p.email.trim())) err.email = 'Enter a valid email';
    setErrors(err);
    if (Object.keys(err).length) return;
    set('profile', { ...p, name: p.name.trim(), email: p.email.trim() });
    toast('Profile saved');
  };

  const pref = (k, label) => (v) => {
    setPref(k, v);
    toast(`${label} ${v ? 'on' : 'off'}`);
  };

  return (
    <>
      <PageHead title="Settings" sub="Your profile and app preferences" />

      <div className="settings">
        <form className="card" onSubmit={saveProfile} noValidate>
          <div className="card-head"><h3>Profile</h3></div>
          <div className="profile-row">
            <span className="avatar big-avatar">{initials(p.name)}</span>
            <div className="form-grid grow">
              <Field label="Name" error={errors.name}><input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
              <Field label="Email" error={errors.email}><input type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} /></Field>
              <Field label="Role" full><input value={p.role} onChange={(e) => setP({ ...p, role: e.target.value })} /></Field>
            </div>
          </div>
          <div className="row gap-sm end">
            <button type="button" className="btn-outline" disabled={!dirty} onClick={() => { setP(state.profile); setErrors({}); }}>Discard</button>
            <button className="btn-primary" disabled={!dirty}><Save size={15} /> Save profile</button>
          </div>
        </form>

        <div className="card">
          <div className="card-head"><h3>Appearance</h3></div>
          <Toggle checked={prefs.dark} onChange={pref('dark', 'Dark mode')} label="Dark mode" desc="Easier on the eyes at night" />
          <Toggle checked={prefs.collapsed} onChange={pref('collapsed', 'Compact sidebar')} label="Compact sidebar" desc="Show only icons in the sidebar (desktop)" />
        </div>

        <div className="card">
          <div className="card-head"><h3>Notifications</h3></div>
          <Toggle checked={prefs.notifyOrders} onChange={pref('notifyOrders', 'New order alerts')} label="New order alerts" desc="Show a notification when an order is created" />
          <Toggle checked={prefs.weeklyReport} onChange={pref('weeklyReport', 'Weekly report')} label="Weekly report" desc="Get a summary every Monday" />
          <Toggle checked={prefs.notifyMarketing} onChange={pref('notifyMarketing', 'Product tips')} label="Product tips & news" desc="Occasional tips to grow your store" />
        </div>

        <div className="card">
          <div className="card-head"><h3>Plan</h3></div>
          <div className="row gap-sm between">
            <span className="row gap-sm"><Gem size={16} className="tone-blue" /> {prefs.premium ? 'Premium' : 'Free'} plan</span>
            <button className="btn-outline" onClick={() => {
              setPref('premium', !prefs.premium);
              toast(prefs.premium ? 'Switched to Free plan' : 'Upgraded to Premium');
            }}>{prefs.premium ? 'Switch to Free' : 'Upgrade to Premium'}</button>
          </div>
        </div>

        <div className="card danger-zone">
          <div className="card-head"><h3>Reset demo data</h3></div>
          <p className="muted small">Puts every product, order, customer and setting back to how the demo started. This can’t be undone.</p>
          <button className="btn-danger" onClick={() => setConfirmReset(true)}><RotateCcw size={15} /> Reset everything</button>
        </div>
      </div>

      <Confirm open={confirmReset} title="Reset all data?" confirmLabel="Reset" onClose={() => setConfirmReset(false)}
        message="All your changes will be lost and the demo data restored."
        onConfirm={() => { reset(); window.location.hash = '/dashboard'; toast('Demo data restored'); }} />
    </>
  );
}
