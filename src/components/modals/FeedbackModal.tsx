import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ResponsiveSheet } from '../ui/ResponsiveSheet';

const QUICK_TAGS = [
  'Clear & Structured',
  'Patient',
  'Hands-On Examples',
  'Great Pacing',
  'Well Prepared',
  'Encouraging',
];

export const FeedbackModal: React.FC = () => {
  const {
    currentUser,
    pendingFeedbackSession,
    dismissFeedbackPrompt,
    submitReview,
    getPeerProfile,
  } = useApp();

  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([
    'Clear & Structured',
  ]);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!pendingFeedbackSession || !currentUser) return null;

  const isTeacher = pendingFeedbackSession.teacher_id === currentUser.id;
  const revieweeId = isTeacher
    ? pendingFeedbackSession.learner_id
    : pendingFeedbackSession.teacher_id;
  const peer = getPeerProfile(revieweeId);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await submitReview({
      sessionId: pendingFeedbackSession.id,
      revieweeId,
      rating,
      tags: selectedTags,
      comment,
    });
    setSubmitting(false);
  };

  return (
    <ResponsiveSheet
      open={Boolean(pendingFeedbackSession)}
      onClose={dismissFeedbackPrompt}
      title="Rate Your Class"
      subtitle={`${pendingFeedbackSession.skill_name} with ${peer?.name || 'Peer'} (${pendingFeedbackSession.actual_mins ?? pendingFeedbackSession.estimated_mins}m completed)`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col items-start py-1">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <motion.button
                key={star}
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
                className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center hover:bg-white/10 transition cursor-pointer"
              >
                <Star
                  className={`h-7 w-7 transition ${
                    star <= rating
                      ? 'fill-amber-300 text-amber-300'
                      : 'text-slate-500'
                  }`}
                />
              </motion.button>
            ))}
          </div>
          <p className="text-xs text-slate-300/80 mt-1 tabular-nums">
            {rating} / 5 stars — recalculates public rating automatically
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-200 mb-2">
            Quick Highlights
          </label>
          <div className="flex flex-wrap gap-2">
            {QUICK_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <motion.button
                  key={tag}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`min-h-[44px] px-3.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'liquid-glass-pill-active text-white font-semibold'
                      : 'liquid-glass-pill text-slate-300'
                  }`}
                >
                  {tag}
                </motion.button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-200 mb-1.5">
            Written Review
          </label>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share what made this session helpful..."
            className="liquid-glass-inner w-full p-3.5 rounded-[16px] text-sm text-white placeholder:text-slate-400/70"
          />
        </div>

        <div className="flex gap-2.5">
          <motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={dismissFeedbackPrompt}
            className="liquid-glass-pill min-h-[44px] px-5 text-slate-200 text-sm font-medium cursor-pointer"
          >
            Later
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={submitting}
            type="submit"
            className="flex-1 min-h-[44px] rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-sm transition cursor-pointer shadow-lg shadow-white/10"
          >
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </motion.button>
        </div>
      </form>
    </ResponsiveSheet>
  );
};
