import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { useSiteConfig } from '../SiteConfigContext';
import { useSupport } from '../SupportContext';
import { supabase } from '../services/supabaseClient';
import { DEFAULT_AVATAR } from '../services/profileAvatar';
import { readProfileImage, changeAccountPassword } from '../services/profileActions';
import { UserProfile } from '../types';
import ProfileStats from './ProfileStats';

const input = 'block w-full mt-1 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2.5 text-gray-900 dark:text-white';
const button = 'rounded-xl bg-primary text-white px-4 py-2.5 font-semibold disabled:opacity-50';
const secondary = 'rounded-xl border border-gray-300 dark:border-gray-600 px-4 py-2.5 disabled:opacity-50';
const card = 'rounded-2xl bg-white dark:bg-surface-dark border border-gray-200 dark:border-gray-700 p-5 space-y-4';

function Toggle({ label, hint, checked, disabled, onChange }: {
  label: string; hint?: string; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void;
}) {
  return <label className="flex items-center justify-between gap-4 cursor-pointer">
    <span><span className="block font-medium">{label}</span>{hint && <span className="block text-sm text-gray-500 dark:text-gray-400 mt-1">{hint}</span>}</span>
    <input type="checkbox" className="w-5 h-5 accent-primary shrink-0" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} />
  </label>;
}

export default function ProfileView() {
  const { user, profile, isLoading, updateProfile, logout, refreshProfile } = useAuth();
  const { config } = useSiteConfig();
  const { addTicket } = useSupport();
  const navigate = useNavigate();
  const english = profile?.language === 'en';
  const t = (bn: string, en: string) => english ? en : bn;
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [interests, setInterests] = useState<string[]>([]);
  const [security, setSecurity] = useState<'email' | 'password' | null>(null);
  const [privacy, setPrivacy] = useState(false);
  const [discovery, setDiscovery] = useState({ maxDistance: 15, minAge: 18, maxAge: 60 });
  const [permission, setPermission] = useState(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);
  const gallerySlot = useRef<number>(0);
  const avatarInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const [removePhoto, setRemovePhoto] = useState<number | 'avatar' | null>(null);

  useEffect(() => {
    if (profile) setDiscovery({
      maxDistance: profile.maxDistance ?? 15, minAge: profile.minAge ?? 18, maxAge: profile.maxAge ?? 60
    });
  }, [profile?.maxDistance, profile?.minAge, profile?.maxAge]);

  async function perform(action: () => Promise<void>, success?: string) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setFeedback(null);
    try {
      await action();
      if (success) setFeedback({ error: false, text: success });
    } catch (err) {
      setFeedback({ error: true, text: err instanceof Error ? err.message : t('সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।', 'Could not save. Please try again.') });
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  async function persist(updates: Partial<UserProfile>) {
    const { error } = await updateProfile(updates);
    if (error) throw new Error(typeof error === 'string' ? error : error.message);
  }
  const saved = t('সংরক্ষণ হয়েছে।', 'Saved.');
  const save = (updates: Partial<UserProfile>) => void perform(() => persist(updates), saved);

  async function upload(file: File | undefined, avatar: boolean) {
    if (!file || !profile) return;
    const slot = gallerySlot.current;
    await perform(async () => {
      const image = await readProfileImage(file);
      if (avatar) await persist({ image });
      else {
        const gallery = [...(profile.gallery || [])];
        gallery[slot] = image;
        await persist({ gallery });
      }
    }, saved);
  }

  function locate() {
    void perform(async () => {
      if (!navigator.geolocation) throw new Error(t('এই ব্রাউজারে অবস্থান পাওয়া যাচ্ছে না।', 'Geolocation is unavailable.'));
      const position = await new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }));
      await persist({
        approximateLat: Number(position.coords.latitude.toFixed(2)),
        approximateLng: Number(position.coords.longitude.toFixed(2))
      });
    }, saved);
  }

  if (!isLoading && !profile && user) return <div role="alert" className="p-6">
    {t('প্রোফাইল লোড করা যায়নি।', 'Could not load your profile.')}
    <button className={button + ' ml-3'} disabled={busy} onClick={() => void perform(refreshProfile)}>{t('আবার চেষ্টা করুন', 'Retry')}</button>
  </div>;
  if (isLoading || !profile || !user) return <p role="status" className="p-6">{t('প্রোফাইল লোড হচ্ছে...', 'Loading profile...')}</p>;
  const gallery = profile.gallery || [];
  const hasLocation = profile.approximateLat != null && profile.approximateLng != null;
  const dirtyDiscovery = discovery.maxDistance !== profile.maxDistance || discovery.minAge !== profile.minAge || discovery.maxAge !== profile.maxAge;
  const options = Array.from(new Set([...(config.interests || []), ...interests]));

  return <div lang={english ? 'en' : 'bn'} className="h-full overflow-y-auto bg-gray-50 dark:bg-background-dark text-gray-900 dark:text-gray-100 pb-12"
    style={{ fontFamily: '"Noto Sans Bengali Variable", "Hind Siliguri", sans-serif' }}>
    <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
      <div aria-live="polite" className="sticky top-0 z-40">
        {feedback && <div role={feedback.error ? 'alert' : 'status'} className={'rounded-xl p-3 shadow-md ' + (feedback.error ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-900')}>
          {feedback.text}
          <button aria-label={t('বন্ধ করুন', 'Dismiss')} className="float-right ml-3" onClick={() => setFeedback(null)}>×</button>
        </div>}
        {busy && <p role="status" className="p-2 bg-white dark:bg-gray-800 rounded-xl">{t('সংরক্ষণ হচ্ছে...', 'Saving...')}</p>}
      </div>

      <section className={card + ' text-center'}>
        <div className="flex justify-center">
          <img src={profile.image || DEFAULT_AVATAR} alt={t('আমার প্রোফাইল ছবি', 'My Profile')} className="w-28 h-28 object-cover rounded-full border-4 border-primary/20" />
        </div>
        <div className="flex justify-center gap-2">
          <button className={secondary} disabled={busy} onClick={() => avatarInput.current?.click()}>{t('ছবি পরিবর্তন', 'Change photo')}</button>
          {profile.image !== DEFAULT_AVATAR && <button className={secondary} disabled={busy} onClick={() => setRemovePhoto('avatar')}>{t('ছবি সরান', 'Remove photo')}</button>}
        </div>
        <input ref={avatarInput} aria-label="Profile photo file" type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => {
          const file = e.target.files?.[0]; e.target.value = ''; void upload(file, true);
        }} />
        <h1 className="text-2xl font-bold">
          {profile.name}{profile.age >= 18 ? ', ' + profile.age : ''}
          {profile.isVerified && <span className="material-icons-round text-blue-500 ml-2 align-middle" title={t('যাচাইকৃত', 'Verified')}>verified</span>}
        </h1>
        <p className="text-gray-500 break-all">{user.email}</p>
        {profile.education && <p>{profile.education}</p>}
        {profile.bio && <p className="whitespace-pre-wrap break-words">{profile.bio}</p>}
        <div className="flex flex-wrap justify-center gap-2">{profile.interests?.map(item => <span className="rounded-full bg-primary/10 px-3 py-1 text-sm" key={item}>{item}</span>)}</div>
        <button className={button} disabled={busy} onClick={() => { setInterests(profile.interests || []); setEditing(true); setFeedback(null); }}>{t('তথ্য ও আগ্রহ সম্পাদনা', 'Edit Info & Interests')}</button>
        <div className="flex justify-center"><ProfileStats completion={profile.completion} english={english} /></div>
        <p className="text-xs text-gray-500">{t('সম্পূর্ণতা নির্ধারণে নাম, বয়স, নিজের ছবি, শিক্ষা, বায়ো ও আগ্রহ গণনা হয়। লাইক হলো অপেক্ষমাণ ইনকামিং অনুরোধ।', 'Completion counts name, age, your photo, education, bio and interests. Likes are pending incoming requests.')}</p>
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('আমার গ্যালারি', 'My Gallery')} <span className="text-sm font-normal text-gray-500">{gallery.length}/4</span></h2>
        <p className="text-sm text-gray-500">{t('সর্বোচ্চ ৪টি ছবি। JPG, PNG বা WebP, প্রতি ফাইল সর্বোচ্চ ৮ MB।', 'Up to 4 photos. JPG, PNG or WebP, up to 8 MB per file.')}</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {gallery.map((image, index) => <div key={index} className="space-y-2">
            <img src={image} className="aspect-square w-full object-cover rounded-xl" alt={t('গ্যালারির ছবি', 'Gallery photo') + ' ' + (index + 1)} />
            <div className="flex gap-2 text-sm">
              <button disabled={busy} className="text-primary" onClick={() => { gallerySlot.current = index; galleryInput.current?.click(); }}>{t('বদলান', 'Replace')}</button>
              <button disabled={busy} className="text-red-500" onClick={() => setRemovePhoto(index)}>{t('সরান', 'Remove')}</button>
            </div>
          </div>)}
          {gallery.length < 4 && <button disabled={busy} className="aspect-square border-2 border-dashed border-primary/40 rounded-xl text-primary" onClick={() => {
            gallerySlot.current = gallery.length; galleryInput.current?.click();
          }}>{t('ছবি যোগ করুন', 'Add Photo')}</button>}
        </div>
        <input ref={galleryInput} aria-label="Gallery photo file" hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
          const file = e.target.files?.[0]; e.target.value = ''; void upload(file, false);
        }} />
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('ডিসকভারি সেটিংস', 'Discovery Settings')}</h2>
        <form className="space-y-4" onSubmit={e => { e.preventDefault(); save(discovery); }}>
          <fieldset disabled={busy} className="space-y-4">
            <label className="block">{t('সর্বোচ্চ আনুমানিক দূরত্ব', 'Maximum approximate distance')} — {discovery.maxDistance} km
              <input type="range" min="1" max="100" aria-label="Maximum Distance" className="block w-full accent-primary mt-3" value={discovery.maxDistance} onChange={e => setDiscovery({ ...discovery, maxDistance: Number(e.target.value) })} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label>{t('সর্বনিম্ন বয়স', 'Minimum age')}<input className={input} aria-label="Minimum age" type="number" min={18} max={discovery.maxAge} required value={discovery.minAge} onChange={e => setDiscovery({ ...discovery, minAge: Number(e.target.value) })} /></label>
              <label>{t('সর্বোচ্চ বয়স', 'Maximum age')}<input className={input} aria-label="Maximum age" type="number" min={discovery.minAge} max={100} required value={discovery.maxAge} onChange={e => setDiscovery({ ...discovery, maxAge: Number(e.target.value) })} /></label>
            </div>
            <p className="text-sm text-gray-500">{hasLocation
              ? t('দূরত্ব আনুমানিক অবস্থান থেকে গণনা হয়। নির্বাচিত সীমায় অবস্থান শেয়ার করা প্রোফাইলগুলো দেখাবে।', 'Distance uses approximate locations. Profiles sharing a location within your limit will appear.')
              : t('বয়সের ফিল্টার চালু আছে। দূরত্বের ফিল্টার চালু করতে নিচের অবস্থান সেট করুন।', 'Age filtering is active. Set your location below to enable the distance filter.')}</p>
            <button className={button} type="submit" disabled={busy || !dirtyDiscovery}>{t('ডিসকভারি সংরক্ষণ', 'Save discovery settings')}</button>
          </fieldset>
        </form>
        <div className="flex flex-wrap gap-2">
          <button className={secondary} disabled={busy} onClick={locate}>{hasLocation ? t('অবস্থান আপডেট', 'Update location') : t('আমার অবস্থান সেট করুন', 'Set my location')}</button>
          {hasLocation && <button className={secondary} disabled={busy} onClick={() => save({ approximateLat: null, approximateLng: null, shareCity: false })}>{t('অবস্থান সরান', 'Clear location')}</button>}
        </div>
        <p className="text-xs text-gray-500">{t('অনুমতি দিলে শুধু আনুমানিক অবস্থান সংরক্ষণ হবে। শেয়ারিং চালু করলে অন্য সদস্যরা আনুমানিক অবস্থান দেখতে পারবেন।', 'With permission, only an approximate location is saved. Enabling sharing lets other members see this approximate location.')}</p>
        <Toggle label={t('ডিসকভারিতে আমাকে দেখান', 'Show me in Discover')} hint={t('বন্ধ করলে নতুন সদস্যরা খুঁজে পাবেন না। আগের ম্যাচের চ্যাট চালু থাকবে।', 'Turning this off hides you from new members. Existing matches can still chat.')} checked={profile.discoveryVisible ?? true} disabled={busy} onChange={checked => save({ discoveryVisible: checked })} />
        <Toggle label={t('অ্যাক্টিভিটি স্ট্যাটাস', 'Activity Status')} hint={t('সাম্প্রতিক অ্যাপ ব্যবহারের সময় দেখান।', 'Share your recent app activity.')} checked={profile.showActivity ?? true} disabled={busy} onChange={checked => save({ showActivity: checked })} />
        <Toggle label={t('অবস্থান শেয়ার করুন', 'Show Location')} hint={t('রাজশাহী শহরের নাম এবং সেট করা আনুমানিক অবস্থান প্রকাশ করে।', 'Shares Rajshahi as your city and your saved approximate location.')} checked={profile.shareCity ?? false} disabled={busy} onChange={checked => save({ shareCity: checked })} />
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('অ্যাকাউন্ট নিরাপত্তা', 'Account Security')}</h2>
        <div className="flex flex-wrap gap-3">
          <button className={secondary} disabled={busy} onClick={() => { setSecurity('email'); setFeedback(null); }}>{t('ইমেইল পরিবর্তন', 'Change Email')}</button>
          <button className={secondary} disabled={busy} onClick={() => { setSecurity('password'); setFeedback(null); }}>{t('পাসওয়ার্ড পরিবর্তন', 'Change Password')}</button>
          <Link className={secondary} to="/forgot-password">{t('পাসওয়ার্ড ভুলে গেছেন?', 'Forgot Password?')}</Link>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('অ্যাপ সেটিংস', 'Application')}</h2>
        <label className="block">{t('ভাষা', 'Language')}
          <select className={input} aria-label="Language" value={profile.language || 'bn'} disabled={busy} onChange={e => save({ language: e.target.value as 'bn' | 'en' })}>
            <option value="bn">বাংলা</option><option value="en">English</option>
          </select>
        </label>
        <p className="text-sm text-gray-500">{t('এই ভাষা My Profile ও অ্যাপের নেভিগেশনে ব্যবহৃত হবে।', 'This language applies to My Profile and app navigation.')}</p>
        <h3 className="font-semibold">{t('নোটিফিকেশন', 'Notifications')}</h3>
        <Toggle label={t('ব্রাউজার নোটিফিকেশন', 'Browser notifications')} hint={t('অ্যাপ খোলা থাকলে নতুন মেসেজ, লাইক ও ম্যাচের খবর পাবেন।', 'Alerts for messages, likes and matches while the app is open.')}
          checked={profile.notifyBrowser ?? false} disabled={busy || permission === 'unsupported'} onChange={checked => void perform(async () => {
            if (checked) {
              const granted = await Notification.requestPermission(); setPermission(granted);
              if (granted !== 'granted') throw new Error(t('ব্রাউজারের নোটিফিকেশন অনুমতি পাওয়া যায়নি।', 'Browser notification permission was not granted.'));
            }
            await persist({ notifyBrowser: checked });
          }, saved)} />
        {permission !== 'granted' && <p className="text-xs text-gray-500">{t('এই ব্রাউজারে নোটিফিকেশন অনুমতি চালু থাকতে হবে।', 'Notification permission must be enabled in this browser.')}</p>}
        <Toggle label={t('ইমেইল আপডেট', 'Email updates')} hint={t('ইমেইল নোটিফিকেশন সার্ভিস যুক্ত হলে চালু হবে। পাসওয়ার্ড রিসেটের ইমেইল চালু আছে।', 'Available after an email notification service is connected. Password reset emails are available.')}
          checked={false} disabled onChange={() => {}} />
        <Toggle label={t('নতুন ফিচারের ঘোষণা', 'Feature announcements')} hint={t('অ্যাপের ঘোষণা ও ব্রাউজার নোটিফিকেশনে নতুন ফিচারের খবর দেখান।', 'Show feature announcements in the app and browser alerts.')}
          checked={profile.notifyPromo ?? false} disabled={busy} onChange={checked => save({ notifyPromo: checked })} />
        {profile.notifyPromo && config.globalAnnouncement && <p className="rounded-xl bg-primary/10 p-3">{config.globalAnnouncement}</p>}
        <button className="text-primary underline" onClick={() => setPrivacy(true)}>{t('গোপনীয়তা নীতি', 'Privacy Policy')}</button>
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('সহায়তা ও যোগাযোগ', 'Help & Support')}</h2>
        <form className="space-y-3" onSubmit={e => {
          e.preventDefault();
          const form = e.currentTarget;
          const issue = String(new FormData(form).get('issue')).trim();
          if (!issue) return;
          void perform(async () => {
            await addTicket({ name: profile.name, email: user.email || '', issue });
            form.reset();
          }, t('আপনার বার্তা জমা হয়েছে।', 'Your message has been submitted.'));
        }}>
          <label className="block">{t('আপনার বার্তা', 'Your message')}<textarea className={input} name="issue" rows={4} required maxLength={3000} disabled={busy} /></label>
          <button className={button} disabled={busy}>{t('বার্তা পাঠান', 'Send Message')}</button>
        </form>
        {config.aboutPage?.contactEmail && <a className="text-primary underline" href={'mailto:' + config.aboutPage.contactEmail}>{t('ইমেইলে যোগাযোগ', 'Email Us')}</a>}
      </section>

      <Link className={card + ' block text-primary font-semibold'} to="/app/premium">{t('প্রিমিয়াম প্ল্যান দেখুন', 'View Premium plans')}</Link>
      <button className={secondary + ' w-full text-red-500'} disabled={busy} onClick={() => void perform(async () => {
        await logout(); navigate('/', { replace: true });
      })}>{t('লগ আউট', 'Log Out')}</button>
    </div>

    {(editing || security || privacy || removePhoto !== null) && <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-label={editing ? 'Edit Profile' : security === 'email' ? 'Change Email' : security === 'password' ? 'Change Password' : privacy ? 'Privacy Policy' : 'Remove photo'}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-900 rounded-2xl p-5 space-y-4">
        <button className="float-right text-xl" aria-label={t('বন্ধ করুন', 'Close')} disabled={busy} onClick={() => { setEditing(false); setSecurity(null); setPrivacy(false); setRemovePhoto(null); }}>×</button>
        {feedback?.error && <p role="alert" className="text-red-500">{feedback.text}</p>}
        {editing && <>
          <h2 className="font-bold text-xl">{t('প্রোফাইল সম্পাদনা', 'Edit Profile')}</h2>
          <form className="space-y-4" onSubmit={e => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            void perform(async () => {
              await persist({ name: String(fields.get('name')).trim(), age: Number(fields.get('age')),
                education: String(fields.get('education')).trim(), bio: String(fields.get('bio')).trim(), interests });
              setEditing(false);
            }, saved);
          }}>
            <fieldset disabled={busy} className="space-y-4">
              <label className="block">{t('নাম', 'Name')}<input className={input} name="name" required maxLength={100} pattern=".*\S.*" defaultValue={profile.name} /></label>
              <label className="block">{t('বয়স', 'Age')}<input className={input} name="age" type="number" required min={18} max={100} defaultValue={profile.age || ''} /></label>
              <label className="block">{t('শিক্ষা', 'Education')}<input className={input} name="education" maxLength={200} defaultValue={profile.education || ''} /></label>
              <label className="block">{t('নিজের সম্পর্কে', 'Bio')}<textarea className={input} name="bio" rows={3} maxLength={1000} defaultValue={profile.bio} /></label>
              <p>{t('আগ্রহ', 'Interests')} ({interests.length}/5)</p>
              <div className="grid grid-cols-2 gap-2">{options.map(item => <button key={item} type="button" aria-pressed={interests.includes(item)} disabled={!interests.includes(item) && interests.length >= 5}
                className={'rounded-lg border p-2 text-sm ' + (interests.includes(item) ? 'bg-primary text-white' : 'border-gray-300 dark:border-gray-600')}
                onClick={() => setInterests(old => old.includes(item) ? old.filter(i => i !== item) : [...old, item])}>{item}</button>)}</div>
              <button className={button} type="submit">{t('পরিবর্তন সংরক্ষণ', 'Save Changes')}</button>
            </fieldset>
          </form>
        </>}
        {security && <>
          <h2 className="font-bold text-xl">{security === 'email' ? t('ইমেইল পরিবর্তন', 'Change Email') : t('পাসওয়ার্ড পরিবর্তন', 'Change Password')}</h2>
          <form className="space-y-4" onSubmit={e => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            void perform(async () => {
              if (security === 'email') {
                const { error } = await supabase.auth.updateUser({ email: String(fields.get('email')).trim() }, { emailRedirectTo: window.location.origin + '/' });
                if (error) throw error;
                setSecurity(null);
                setFeedback({ error: false, text: t('Supabase-এর নিশ্চিতকরণ ইমেইলের নির্দেশনা অনুসরণ করুন। যাচাই শেষ হলে নতুন ইমেইল দেখাবে।', 'Follow the Supabase confirmation emails. Your email changes after confirmation.') });
              } else {
                const password = String(fields.get('password'));
                if (password !== fields.get('confirmation')) throw new Error(t('নতুন পাসওয়ার্ড দুটি মিলছে না।', 'The new passwords do not match.'));
                await changeAccountPassword(user.id, user.email || '', String(fields.get('current')), password);
                setSecurity(null);
                setFeedback({ error: false, text: t('পাসওয়ার্ড পরিবর্তন হয়েছে।', 'Your password has been changed.') });
              }
            });
          }}>
            <fieldset disabled={busy} className="space-y-4">
              {security === 'email' ? <>
                <label className="block">{t('নতুন ইমেইল', 'New email')}<input name="email" className={input} type="email" required autoComplete="email" /></label>
                <p className="text-sm text-gray-500">{t('নিশ্চিতকরণের লিংক বর্তমান এবং নতুন ইমেইলে আসতে পারে।', 'Confirmation links may be sent to both your current and new email addresses.')}</p>
              </> : <>
                <label className="block">{t('বর্তমান পাসওয়ার্ড', 'Current password')}<input name="current" className={input} type="password" autoComplete="current-password" required /></label>
                <label className="block">{t('নতুন পাসওয়ার্ড', 'New password')}<input name="password" className={input} type="password" autoComplete="new-password" required minLength={8} /></label>
                <label className="block">{t('নতুন পাসওয়ার্ড আবার লিখুন', 'Confirm new password')}<input name="confirmation" className={input} type="password" autoComplete="new-password" required minLength={8} /></label>
                <p className="text-sm text-gray-500">{t('কমপক্ষে ৮ অক্ষর। বর্তমান পাসওয়ার্ড ভুলে গেলে Forgot Password ব্যবহার করুন।', 'At least 8 characters. Use Forgot Password if you cannot remember your current password.')}</p>
              </>}
              <button className={button}>{security === 'email' ? t('নিশ্চিতকরণ পাঠান', 'Send confirmation') : t('পাসওয়ার্ড পরিবর্তন', 'Update password')}</button>
            </fieldset>
          </form>
        </>}
        {removePhoto !== null && <>
          <h2 className="font-bold text-xl">{t('এই ছবিটি সরাতে চান?', 'Remove this photo?')}</h2>
          <button className={button} disabled={busy} onClick={() => void perform(async () => {
            await persist(removePhoto === 'avatar' ? { image: DEFAULT_AVATAR } : { gallery: gallery.filter((_, i) => i !== removePhoto) });
            setRemovePhoto(null);
          }, saved)}>{t('হ্যাঁ, সরান', 'Yes, remove')}</button>
        </>}
        {privacy && <>
          <h2 className="font-bold text-xl">{t('গোপনীয়তা ও প্রোফাইলের তথ্য', 'Privacy and profile information')}</h2>
          <p>{t('ম্যাচ খোঁজা ও অ্যাকাউন্ট চালানোর জন্য আপনার দেওয়া নাম, ইমেইল ও প্রোফাইল তথ্য সংরক্ষণ করা হয়।', 'Your name, email and profile details are stored to operate your account and help you find matches.')}</p>
          <p>{t('ডিসকভারি বন্ধ করলে নতুন সদস্যদের কাছ থেকে প্রোফাইল লুকানো হয়। আগের ম্যাচগুলো আপনার প্রোফাইল ও কথোপকথন দেখতে পারে।', 'Turning Discover visibility off hides your profile from new members. Existing matches can still see your profile and conversation.')}</p>
          <p>{t('অবস্থান দিলে আনুমানিক অবস্থান সংরক্ষণ হয়। অবস্থান শেয়ার করার নিয়ন্ত্রণ আপনার হাতে। ছবি ও গ্যালারি দৃশ্যমান প্রোফাইলের অংশ।', 'Only an approximate location is saved when you provide one. You control location sharing. Photos and gallery images are part of your visible profile.')}</p>
          <p>{t('মেসেজ Supabase-এ সংরক্ষণ হয়। কথোপকথনের সদস্যরাই মেসেজ পড়তে পারেন। এই চ্যাটে end-to-end encryption নেই।', 'Messages are stored in Supabase and restricted to conversation participants. This chat does not provide end-to-end encryption.')}</p>
        </>}
      </div>
    </div>}
  </div>;
}
