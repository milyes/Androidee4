import React, { useState } from 'react';
import {
  Mic,
  Waves,
  Cloud,
  CloudUpload,
  Users,
  Tv,
  Terminal,
  Sparkles,
  UserCircle2,
  Palette,
  Camera,
  Smartphone,
  Store,
  Zap,
} from 'lucide-react';
import { useAudioSync } from './context/AudioSyncContext';
import { NavigationTab } from './types/models';
import { RecorderVaultScreen } from './screens/RecorderVaultScreen';
import { VoiceRecorderScreen } from './screens/VoiceRecorderScreen';
import { RecordingScreen } from './screens/RecordingScreen';
import { CloudSyncScreen } from './screens/CloudSyncScreen';
import { GoogleDriveSyncScreen } from './screens/GoogleDriveSyncScreen';
import { ContactsScreen } from './screens/ContactsScreen';
import { LiveStreamScreen } from './screens/LiveStreamScreen';
import { TermuxMacroScreen } from './screens/TermuxMacroScreen';
import { AiStudioScreen } from './screens/AiStudioScreen';
import { LoginScreen } from './screens/LoginScreen';
import { ToastContainer } from './components/ToastContainer';
import { RealModeSettingsDialog } from './components/RealModeSettingsDialog';
import { DeviceConfigurationDataDialog } from './components/DeviceConfigurationDataDialog';
import { CameraCaptureDialog } from './components/CameraCaptureDialog';
import { PlayStoreListingDialog } from './components/PlayStoreListingDialog';
import { ThemePickerDialog } from './components/ThemePickerDialog';

export const App: React.FC = () => {
  const {
    currentTab,
    setCurrentTab,
    language,
    setLanguage,
    isFr,
    tr,
    isRealDeviceModeGlobal,
    isGoogleAccountConnected,
  } = useAudioSync();

  const [showRealModeDialog, setShowRealModeDialog] = useState(false);
  const [showDeviceConfigDialog, setShowDeviceConfigDialog] = useState(false);
  const [showCameraDialog, setShowCameraDialog] = useState(false);
  const [showPlayStoreDialog, setShowPlayStoreDialog] = useState(false);
  const [showThemeDialog, setShowThemeDialog] = useState(false);

  const renderScreen = () => {
    switch (currentTab) {
      case 'VOICE_RECORDER':
        return <VoiceRecorderScreen />;
      case 'LIVE_RECORDING':
        return <RecordingScreen />;
      case 'CLOUD_SYNC':
        return <CloudSyncScreen />;
      case 'GOOGLE_DRIVE_SYNC':
        return <GoogleDriveSyncScreen />;
      case 'CONTACTS':
        return <ContactsScreen />;
      case 'LIVE_STREAM':
        return <LiveStreamScreen />;
      case 'TERMUX_MACROS':
        return <TermuxMacroScreen />;
      case 'AI_STUDIO':
        return <AiStudioScreen />;
      case 'ACCOUNT':
        return <LoginScreen onOpenDeviceConfig={() => setShowDeviceConfigDialog(true)} />;
      case 'RECORDER_VAULT':
      default:
        return <RecorderVaultScreen />;
    }
  };

  const bottomTabs: Array<{
    id: NavigationTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isLiveBadge?: boolean;
  }> = [
    { id: 'RECORDER_VAULT', label: tr('Enregistreur', 'Recorder'), icon: Mic },
    { id: 'CLOUD_SYNC', label: 'Drive Sync', icon: Cloud },
    { id: 'CONTACTS', label: 'Contacts', icon: Users },
    { id: 'LIVE_STREAM', label: 'BEIN 1 HF', icon: Tv, isLiveBadge: true },
    { id: 'TERMUX_MACROS', label: 'Macros', icon: Terminal },
    { id: 'AI_STUDIO', label: tr('IA Studio', 'AI Studio'), icon: Sparkles },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ash-bg)] text-[var(--ash-text-primary)]">
      {/* Sticky TopBar */}
      <header className="sticky top-0 z-40 border-b border-[var(--ash-outline)]/40 bg-[var(--ash-surface)]/95 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setCurrentTab('RECORDER_VAULT')}
            className="text-left min-w-0"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-base sm:text-lg tracking-tight text-[var(--ash-text-primary)]">
                Audio Sync Hub
              </span>
              {isFr && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-500/20 text-cyan-300 border border-cyan-400/30">
                  VERSION FR 🇫🇷
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--ash-text-secondary)] truncate">
              Z-CORE Voice &amp; Google Drive Sync Infrastructure
            </p>
          </button>

          {/* TopBar Quick Actions */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {/* MODE RÉEL Chip */}
            <button
              type="button"
              onClick={() => setShowRealModeDialog(true)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border transition-colors ${
                isRealDeviceModeGlobal
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                  : 'bg-amber-500/20 text-amber-300 border-amber-400/40'
              }`}
              title={tr('Paramètres Mode Réel', 'Real Mode Settings')}
            >
              <Zap className="w-3 h-3" />
              {tr('MODE RÉEL', 'REAL MODE')}
            </button>

            {/* FR/EN Toggle */}
            <button
              type="button"
              onClick={() => setLanguage(isFr ? 'en' : 'fr')}
              className="px-2 py-1 rounded-lg border border-[var(--ash-outline)]/50 text-[11px] font-extrabold text-[var(--ash-primary)] hover:bg-white/5"
              title={tr('Changer la langue', 'Switch language')}
            >
              {isFr ? 'FR' : 'EN'}
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('VOICE_RECORDER')}
              className={`p-1.5 rounded-lg hover:bg-white/10 ${
                currentTab === 'VOICE_RECORDER' ? 'text-[var(--ash-primary)] bg-white/10' : ''
              }`}
              title={tr('Studio Micro', 'Voice Studio')}
            >
              <Mic className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('LIVE_RECORDING')}
              className={`p-1.5 rounded-lg hover:bg-white/10 ${
                currentTab === 'LIVE_RECORDING' ? 'text-emerald-400 bg-white/10' : ''
              }`}
              title={tr('Enregistreur Waveform', 'Waveform Recorder')}
            >
              <Waves className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('GOOGLE_DRIVE_SYNC')}
              className={`p-1.5 rounded-lg hover:bg-white/10 ${
                currentTab === 'GOOGLE_DRIVE_SYNC' ? 'text-emerald-400 bg-white/10' : ''
              }`}
              title={tr('Statut Google Drive', 'Google Drive Status')}
            >
              <CloudUpload className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('ACCOUNT')}
              className={`p-1.5 rounded-lg hover:bg-white/10 ${
                currentTab === 'ACCOUNT'
                  ? 'text-[var(--ash-primary)] bg-white/10'
                  : isGoogleAccountConnected
                  ? 'text-emerald-400'
                  : 'text-slate-400'
              }`}
              title={tr('Compte Google', 'Google Account')}
            >
              <UserCircle2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowThemeDialog(true)}
              className="p-1.5 rounded-lg hover:bg-white/10"
              title={tr('Thème & Langue', 'Theme & Language')}
            >
              <Palette className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('LIVE_STREAM')}
              className={`p-1.5 rounded-lg hover:bg-white/10 ${
                currentTab === 'LIVE_STREAM' ? 'text-red-400 bg-white/10' : ''
              }`}
              title="Live TV / HLS"
            >
              <Tv className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowCameraDialog(true)}
              className="p-1.5 rounded-lg hover:bg-white/10"
              title={tr('Caméra WebRTC', 'WebRTC Camera')}
            >
              <Camera className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowDeviceConfigDialog(true)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-cyan-400"
              title={tr('Specs Galaxy S22 & Config', 'Galaxy S22 Specs & Config')}
            >
              <Smartphone className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowPlayStoreDialog(true)}
              className="p-1.5 rounded-lg hover:bg-white/10 text-emerald-400"
              title="Google Play Store"
            >
              <Store className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-5 pt-4 pb-24">
        {renderScreen()}
      </main>

      {/* Fixed 6-Tab Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-[var(--ash-outline)]/40 bg-[var(--ash-surface)]/95 backdrop-blur-md">
        <div className="max-w-5xl mx-auto grid grid-cols-6">
          {bottomTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive =
              currentTab === tab.id ||
              (tab.id === 'CLOUD_SYNC' && currentTab === 'GOOGLE_DRIVE_SYNC') ||
              (tab.id === 'RECORDER_VAULT' &&
                (currentTab === 'VOICE_RECORDER' || currentTab === 'LIVE_RECORDING'));

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCurrentTab(tab.id)}
                className={`relative flex flex-col items-center justify-center py-2 px-1 text-[10px] font-bold transition-colors ${
                  isActive
                    ? 'text-[var(--ash-primary)] bg-[var(--ash-primary)]/10'
                    : 'text-[var(--ash-text-secondary)] hover:text-[var(--ash-text-primary)]'
                }`}
              >
                <div className="relative">
                  <Icon className="w-5 h-5" />
                  {tab.isLiveBadge && (
                    <span className="absolute -top-1.5 -right-4 px-1 rounded bg-red-600 text-white text-[8px] font-extrabold">
                      LIVE
                    </span>
                  )}
                </div>
                <span className="mt-1 truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Dialogs & Toasts */}
      <RealModeSettingsDialog
        open={showRealModeDialog}
        onClose={() => setShowRealModeDialog(false)}
        onOpenDeviceConfig={() => setShowDeviceConfigDialog(true)}
      />
      <DeviceConfigurationDataDialog
        open={showDeviceConfigDialog}
        onClose={() => setShowDeviceConfigDialog(false)}
      />
      <CameraCaptureDialog
        open={showCameraDialog}
        onClose={() => setShowCameraDialog(false)}
      />
      <PlayStoreListingDialog
        open={showPlayStoreDialog}
        onClose={() => setShowPlayStoreDialog(false)}
      />
      <ThemePickerDialog
        open={showThemeDialog}
        onClose={() => setShowThemeDialog(false)}
      />
      <ToastContainer />
    </div>
  );
};

export default App;
