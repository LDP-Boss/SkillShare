import React, { useState } from 'react';
import {
  Eye,
  LogOut,
  Moon,
  Palette,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { unlockAmbientAudioContext } from './AmbientAudio';
import { AppearanceStudio } from './AppearanceStudio';
import { GlassButton } from './glass';

interface TopUtilityControlsProps {
  /** Compact mode for authenticated top bar vs full unauthenticated landing header */
  showDemoAction?: boolean;
}

export const TopUtilityControls: React.FC<TopUtilityControlsProps> = ({
  showDemoAction = true,
}) => {
  const { isAuthenticated, isDemoMode, enterDemoMode, exitDemoMode } = useApp();
  const { mode, toggleMode, soundscape, audioPlaying, setAudioPlaying } =
    useTheme();
  const [appearanceOpen, setAppearanceOpen] = useState(false);

  const showAudioPill = soundscape !== 'off' || audioPlaying;

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pointer-events-auto">
        {showDemoAction && !isAuthenticated && (
          <GlassButton
            variant="primary"
            onClick={enterDemoMode}
            title="Preview this app with sample data without logging in"
            className="px-4 text-xs"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Demo</span>
          </GlassButton>
        )}

        {showDemoAction && isDemoMode && (
          <GlassButton
            variant="danger"
            onClick={exitDemoMode}
            title="Exit Demo Preview and return to Sign In"
            className="px-3.5 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Exit Demo</span>
          </GlassButton>
        )}

        {showAudioPill && (
          <GlassButton
            variant="pill"
            onClick={() => {
              if (!audioPlaying) {
                unlockAmbientAudioContext();
                setAudioPlaying(true);
              } else {
                setAudioPlaying(false);
              }
            }}
            aria-label={
              audioPlaying ? 'Mute ambient music' : 'Play ambient music'
            }
            title={
              audioPlaying ? 'Mute ambient music' : 'Resume ambient music'
            }
            className="px-3 text-xs"
          >
            {audioPlaying ? (
              <Volume2 className="h-4 w-4 text-emerald-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </GlassButton>
        )}

        <GlassButton
          variant="pill"
          onClick={toggleMode}
          aria-label={
            mode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
          }
          title={
            mode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
          }
          className="px-3 text-xs"
        >
          {mode === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-200" />
          ) : (
            <Moon className="h-4 w-4 text-indigo-300" />
          )}
          <span className="hidden sm:inline">
            {mode === 'dark' ? 'Light' : 'Dark'}
          </span>
        </GlassButton>

        <GlassButton
          variant="pill"
          onClick={() => setAppearanceOpen(true)}
          aria-label="Open Appearance Studio"
          className="px-3.5 text-xs"
        >
          <Palette className="h-4 w-4 text-cyan-300" />
          <span>Appearance</span>
        </GlassButton>
      </div>

      <AppearanceStudio
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
      />
    </>
  );
};
