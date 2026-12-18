import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Mail, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ResponsiveSheet } from '../ui/ResponsiveSheet';

interface ReportIssueModalProps {
  open: boolean;
  onClose: () => void;
}

const ISSUE_CATEGORIES = [
  'Bug / UI Issue',
  'Login / Password Reset',
  'Credits & Booking',
  'Feature Request',
  'Safety / Moderation',
] as const;

const RECIPIENT_EMAIL = 'kolnati08@gmail.com';
const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${RECIPIENT_EMAIL}`;

export const ReportIssueModal: React.FC<ReportIssueModalProps> = ({
  open,
  onClose,
}) => {
  const { currentUser, activeTab, isDemoMode } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<string>(ISSUE_CATEGORIES[0]);
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [includeContext, setIncludeContext] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (currentUser?.name && !name) {
      setName(currentUser.name);
    }
    setErrorMsg(null);
  }, [open, currentUser?.name, name]);

  const buildTechnicalSummary = () => {
    if (!includeContext) return 'Not included';
    return [
      `Route: ${window.location.pathname}${window.location.search}`,
      `Active Tab: ${activeTab}`,
      `Mode: ${isDemoMode ? 'Interactive Preview' : 'Live'}`,
      `User ID: ${currentUser?.id || 'Guest'}`,
      `Viewport: ${window.innerWidth}x${window.innerHeight}`,
      `User-Agent: ${navigator.userAgent}`,
      `UTC: ${new Date().toISOString()}`,
    ].join(' | ');
  };

  const buildMailtoHref = () => {
    const mailSubject = encodeURIComponent(
      `[Skill Share - ${category}] ${subject || 'Issue Report'}`
    );
    const bodyLines = [
      `From: ${name || 'Anonymous'} (${email || 'No email provided'})`,
      `Category: ${category}`,
      '',
      details,
      '',
      `---`,
      buildTechnicalSummary(),
    ].join('\n');
    return `mailto:${RECIPIENT_EMAIL}?subject=${mailSubject}&body=${encodeURIComponent(bodyLines)}`;
  };

  const handleClose = () => {
    if (sent) {
      setSubject('');
      setDetails('');
      setSent(false);
    }
    setErrorMsg(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !email.trim() || !subject.trim() || !details.trim()) {
      setErrorMsg('Please fill out all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(FORMSUBMIT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          _replyto: email.trim(),
          _subject: `[Skill Share Issue] ${subject.trim()}`,
          category,
          message: details.trim(),
          technical_context: buildTechnicalSummary(),
          _template: 'table',
          _captcha: 'false',
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        success?: string | boolean;
        message?: string;
      };

      if (!response.ok || data.success === 'false' || data.success === false) {
        throw new Error(
          data.message ||
            'Direct mail delivery could not complete automatically.'
        );
      }

      setSent(true);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not reach the mail relay service.';
      setErrorMsg(
        `${msg} You can still send this directly using your email app below.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveSheet
      open={open}
      onClose={handleClose}
      title="Report an Issue / Feedback"
      subtitle={`Sent directly to LDP (${RECIPIENT_EMAIL})`}
    >
      {sent ? (
        <div className="space-y-4">
          <div
            role="status"
            className="liquid-glass-inner rounded-[18px] border-emerald-400/45 bg-emerald-500/15 p-4 text-xs text-emerald-100 flex items-start gap-2.5 leading-relaxed"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">
                Issue report delivered!
              </p>
              <p className="mt-1 text-emerald-100/90">
                Your message has been sent to{' '}
                <strong>{RECIPIENT_EMAIL}</strong>. Thank you for helping improve
                Skill Share.
              </p>
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={handleClose}
            className="w-full min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-sm transition cursor-pointer"
          >
            Done
          </motion.button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {errorMsg && (
            <div
              role="alert"
              className="liquid-glass-inner rounded-[16px] border-rose-400/40 bg-rose-500/15 p-3 text-xs text-rose-100 space-y-2"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              <a
                href={buildMailtoHref()}
                className="liquid-glass-pill min-h-[38px] px-3.5 text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                <Mail className="h-3.5 w-3.5 text-cyan-300" />
                Open in Email App
              </a>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-200 mb-1">
                Your Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-200 mb-1">
                Your Email (for reply)
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-200 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-sm text-white"
            >
              {ISSUE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-200 mb-1">
              Issue Summary
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Short description of the issue..."
              className="liquid-glass-inner w-full min-h-[44px] px-3.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-200 mb-1">
              What happened?
            </label>
            <textarea
              rows={4}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Steps to reproduce, expected behavior, or your feedback..."
              className="liquid-glass-inner w-full p-3.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-300/85 cursor-pointer select-none py-1">
            <input
              type="checkbox"
              checked={includeContext}
              onChange={(e) => setIncludeContext(e.target.checked)}
              className="h-4 w-4 rounded accent-cyan-300 cursor-pointer"
            />
            <span>Include device & route info to help debug faster</span>
          </label>

          <div className="flex gap-2.5 pt-1">
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleClose}
              className="liquid-glass-pill min-h-[44px] px-4 text-slate-200 text-sm font-medium cursor-pointer"
            >
              Cancel
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={submitting}
              type="submit"
              className="flex-1 min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-lg shadow-white/10"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Sending Report...' : 'Send Issue Report'}
            </motion.button>
          </div>
        </form>
      )}
    </ResponsiveSheet>
  );
};
