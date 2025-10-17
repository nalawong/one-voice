'use client';

import { useState } from 'react';
import { AudioInput } from '@/components/audio-input';
import { AudioConfigure } from '@/components/audio-configure';
import { AudioOutput } from '@/components/audio-output';
import { AudioHistory } from '@/components/audio-history';
import { AudioHistoryItem, saveAudioToHistory } from '@/lib/audio-utils';

export default function HomePage() {
  const [inputAudio, setInputAudio] = useState<Blob | null>(null);
  const [referenceAudio, setReferenceAudio] = useState<Blob | null>(null);
  const [outputAudio, setOutputAudio] = useState<Blob | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(0);

  const handleInputAudioChange = (audioBlob: Blob | null) => {
    setInputAudio(audioBlob);
  };

  const handleReferenceAudioChange = (audioBlob: Blob | null) => {
    setReferenceAudio(audioBlob);
  };

  const handleGenerate = async (settings: {
    voice: string;
    referenceAudio: Blob | null;
    steps: number;
    speed: number;
    advanced: boolean;
  }) => {
    if (!inputAudio) {
      alert('Please provide input audio first');
      return;
    }

    // Save both input and reference audio to history
    if (inputAudio) {
      const audioSettings = {
        voice: settings.voice,
        steps: settings.steps,
        speed: settings.speed,
        advanced: settings.advanced
      };
      await saveAudioToHistory(inputAudio, 'recording', undefined, audioSettings, referenceAudio || undefined);
    }

    // Trigger history refresh after a short delay to allow audio to be saved
    setTimeout(() => {
      setHistoryRefreshTrigger(prev => prev + 1);
    }, 100);

    setIsGenerating(true);
    setProgress(0);
    setOutputAudio(null);

    // Simulate generation progress
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + Math.random() * 15;
      });
    }, 200);

    // Simulate generation delay
    setTimeout(() => {
      clearInterval(progressInterval);
      setProgress(100);
      
      // Create mock output audio blob
      const mockOutputBlob = new Blob(['Mock generated audio content'], { 
        type: 'audio/wav' 
      });
      
      setOutputAudio(mockOutputBlob);
      setIsGenerating(false);

      // Audio history is now handled by the AudioHistory component
    }, 3000);
  };

  const handleReset = () => {
    setInputAudio(null);
    setReferenceAudio(null);
    setOutputAudio(null);
    setIsGenerating(false);
    setProgress(0);
  };

  const handleAudioSelectFromHistory = (audioItem: AudioHistoryItem) => {
    setInputAudio(audioItem.blob);
    // Trigger history refresh to ensure UI is up to date
    setHistoryRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-4xl font-bold text-center">Voice Masking</h1>
          <p className="text-center text-muted-foreground mt-2">
            Transform your voice with AI-powered voice masking technology
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Three Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Column 1: Dual Audio Inputs */}
          <div className="space-y-4">
             {/* Row 1: Input Audio */}
             <AudioInput 
               key="inputAudio"
               title="Input Audio"
               onAudioChange={handleInputAudioChange}
               onReset={handleReset}
             />
             {/* Row 2: Reference Audio */}
             <AudioInput
               key="targetAudio"
               title="Reference Audio"
               onAudioChange={handleReferenceAudioChange}
               onReset={handleReset}
             />
          </div>

          {/* Column 2: Configure */}
          <div className="space-y-4">
            <AudioConfigure 
              onGenerate={handleGenerate}
              onReset={handleReset}
              isGenerating={isGenerating}
              inputAudio={inputAudio}
              referenceAudio={referenceAudio}
            />
          </div>

          {/* Column 3: Audio Output */}
          <div className="space-y-4">
            <AudioOutput 
              outputAudio={outputAudio}
              isGenerating={isGenerating}
              progress={progress}
            />
          </div>
        </div>

        {/* Audio History - Full Width */}
        <div className="mb-8">
          <AudioHistory 
            showAll={false}
            onAudioSelect={handleAudioSelectFromHistory}
            refreshTrigger={historyRefreshTrigger}
          />
        </div>

      </main>

      {/* Footer */}
      <footer className="border-t mt-16">
        <div className="container mx-auto px-4 py-6">
          <p className="text-center text-sm text-muted-foreground">
            One Voice - Through every tribe, every tongue
          </p>
        </div>
      </footer>
    </div>
  );
}