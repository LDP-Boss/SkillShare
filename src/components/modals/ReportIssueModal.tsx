import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Mail,
  Send,
} from 'lucide-react';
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
const REQUEST_TIMEOUT_MS = 12000;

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
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (currentUser?.name) {
      setName((prev) => prev || currentUser.name);
    }
    setErrorMsg(null);
  }, [open, currentUser?.name]);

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

  const buildPlainBody = () =>
    [
      `From: ${name || 'Anonymous'} (${email || 'No email provided'})`,
      `Category: ${category}`,
      '',
      details,
      '',
      '---',
      buildTechnicalSummary(),
    ].join('\n');

  const buildMailtoHref = () => {
    const mailSubject = encodeURIComponent(
      `[Skill Share - ${category}] ${subject || 'Issue Report'}`
    );
    const body = encodeURIComponent(buildPlainBody());
    return `mailto:${RECIPIENT_EMAIL}?subject=${mailSubject}&body=${body}`;
  };

  const buildGmailHref = () => {
    const mailSubject = encodeURIComponent(
      `[Skill Share - ${category}] ${subject || 'Issue Report'}`
    );
    const body = encodeURIComponent(buildPlainBody());
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${RECIPIENT_EMAIL}&su=${mailSubject}&body=${body}`;
  };

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(
        `To: ${RECIPIENT_EMAIL}\nSubject: [Skill Share - ${category}] ${subject}\n\n${buildPlainBody()}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleClose = () => {
    if (sent) {
      setSubject('');
      setDetails('');
      setSent(false);
    }
    setSubmitting(false);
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

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('email', email.trim());
      formData.append('_replyto', email.trim());
      formData.append('_subject', `[Skill Share Issue] ${subject.trim()}`);
      formData.append('category', category);
      formData.append('message', details.trim());
      formData.append('technical_context', buildTechnicalSummary());
      formData.append('_template', 'table');
      formData.append('_captcha', 'false');

      const response = await fetch(FORMSUBMIT_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: formData,
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => ({}))) as {
        success?: string | boolean;
        message?: string;
      };

      if (!response.ok || data.success === 'false' || data.success === false) {
        throw new Error(
          data.message ||
            'Direct mail relay did not accept the submission automatically.'
        );
      }

      setSent(true);
    } catch (err) {
      const isAbort =
        err instanceof DOMException && err.name === 'AbortError';
      const msg = isAbort
        ? 'The mail relay timed out after 12 seconds.'
        : err instanceof Error
          ? err.message
          : 'Could not reach the mail relay service.';
      setErrorMsg(
        `${msg} Send immediately via Gmail or your Email App below:`
      );
    } finally {
      window.clearTimeout(timeoutId);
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
              className="liquid-glass-inner rounded-[16px] border-rose-400/40 bg-rose-500/15 p-3.5 text-xs text-rose-100 space-y-2.5"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-rose-300 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={buildGmailHref()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-glass-pill min-h-[38px] px-3.5 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-cyan-300" />
                  Open in Gmail
                </a>
                <a
                  href={buildMailtoHref()}
                  className="liquid-glass-pill min-h-[38px] px-3.5 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <Mail className="h-3.5 w-3.5 text-cyan-300" />
                  Email App
                </a>
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="liquid-glass-pill min-h-[38px] px-3.5 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-cyan-300" />
                      Copy
                    </>
                  )}
                </button>
              </div>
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
