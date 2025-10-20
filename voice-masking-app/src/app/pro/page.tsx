'use client';

import { useState, useEffect } from 'react';
import { AudioInput } from '@/components/audio-input';
import { AudioConfigure } from '@/components/audio-configure';
import { AudioOutput } from '@/components/audio-output';
import { AudioHistory } from '@/components/audio-history';
import { AudioHistoryItem, saveAudioToHistory, updateAudioHistoryWithOutput, updateMostRecentHistoryWithOutput } from '@/lib/audio-utils';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  const [inputAudio, setInputAudio] = useState<Blob | null>(null);
  const [referenceAudio, setReferenceAudio] = useState<Blob | null>(null);
  const [outputAudio, setOutputAudio] = useState<Blob | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(0);
  const [currentHistoryId, setCurrentHistoryId] = useState<string | null>(null);
  const [isCustomVoiceSelected, setIsCustomVoiceSelected] = useState(false);

  // Debug: Track when currentHistoryId changes
  useEffect(() => {
    console.log('currentHistoryId changed to:', currentHistoryId);
  }, [currentHistoryId]);

  const [inputAudioSource, setInputAudioSource] = useState<'recording' | 'upload' | null>(null);

  const handleInputAudioChange = (audioBlob: Blob | null, source: 'recording' | 'upload' | null) => {
    console.log('Input audio changed, clearing current history ID. Previous currentHistoryId:', currentHistoryId, 'isGenerating:', isGenerating, 'source:', source);
    setInputAudio(audioBlob);
    setInputAudioSource(source);
    // Only clear current history ID when input audio changes if we're not currently generating
    if (!isGenerating) {
      setCurrentHistoryId(null);
    } else {
      console.log('Not clearing currentHistoryId because we are currently generating');
    }
  };

  const handleReferenceAudioChange = (audioBlob: Blob | null) => {
    setReferenceAudio(audioBlob);
  };

  const handleCustomVoiceSelectionChange = (isCustomSelected: boolean) => {
    setIsCustomVoiceSelected(isCustomSelected);
  };

  const handleGenerate = async (settings: {
    voice: string;
    referenceAudio: Blob | null;
    steps: number;
    speed: number;
    advanced: boolean;
  }) => {
    console.log('handleGenerate called with currentHistoryId:', currentHistoryId);
    if (!inputAudio) {
      alert('Please provide input audio first');
      return;
    }

    // Save both input and reference audio to history (only if we don't already have a current history ID)
    if (inputAudio && !currentHistoryId) {
      console.log('Creating new history item for input audio');
      const audioSettings = {
        voice: settings.voice,
        steps: settings.steps,
        speed: settings.speed,
        advanced: settings.advanced
      };
      const historyItem = await saveAudioToHistory(inputAudio, inputAudioSource || 'recording', undefined, audioSettings, referenceAudio || undefined);
      console.log('Created history item with ID:', historyItem.id);
      setCurrentHistoryId(historyItem.id);
      console.log('Set currentHistoryId to:', historyItem.id);
    } else if (currentHistoryId) {
      console.log('Using existing history ID:', currentHistoryId);
    } else {
      console.log('No input audio or currentHistoryId, skipping history save');
    }

    // Trigger history refresh after a short delay to allow audio to be saved
    setTimeout(() => {
      setHistoryRefreshTrigger(prev => prev + 1);
    }, 100);

    setIsGenerating(true);
    setProgress(0);
    setOutputAudio(null);

    // Simulate generation progress for UI feedback
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        const stopAt = Math.floor(Math.random() * 5) + 90; // Random int between 90 and 95
        if (prev >= stopAt) {
          clearInterval(progressInterval);
          return stopAt;
        }
        return prev + Math.random() * 5;
      });
    }, 200);
  };

  const handleOutputAudio = async (audioBlob: Blob) => {
    console.log('handleOutputAudio called with blob size:', audioBlob.size, 'currentHistoryId:', currentHistoryId);
    setOutputAudio(audioBlob);
    setProgress(100);
    setIsGenerating(false);
    
    // Try to save output audio to history using currentHistoryId first, then fallback to most recent
    try {
      if (currentHistoryId) {
        console.log('Saving output audio to history with ID:', currentHistoryId);
        await updateAudioHistoryWithOutput(currentHistoryId, audioBlob);
        console.log('Successfully saved output audio to history with currentHistoryId');
      } else {
        console.log('No currentHistoryId, saving to most recent history item');
        await updateMostRecentHistoryWithOutput(audioBlob);
        console.log('Successfully saved output audio to most recent history item');
      }
      
      // Trigger history refresh with a small delay to ensure UI updates
      setTimeout(() => {
        console.log('Triggering history refresh');
        setHistoryRefreshTrigger(prev => prev + 1);
      }, 100);
    } catch (error) {
      console.error('Error saving output audio to history:', error);
    }
  };

  const handleReset = () => {
    setInputAudio(null);
    setReferenceAudio(null);
    setOutputAudio(null);
    setIsGenerating(false);
    setProgress(0);
    setCurrentHistoryId(null);
    setInputAudioSource(null);
    setIsCustomVoiceSelected(false);
  };

  const handleAudioSelectFromHistory = (audioItem: AudioHistoryItem) => {
    setInputAudio(audioItem.blob);
    setInputAudioSource(audioItem.type);
    // Trigger history refresh to ensure UI is up to date
    setHistoryRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="flex-1">
              <h1 className="text-4xl font-bold text-center">
                One Voice
                <span className="ml-2 text-sm font-semibold text-blue-600 border-2 border-blue-600 rounded-md px-2 py-1">PRO</span>
              </h1>
              <p className="text-center text-muted-foreground mt-2">
                Transform your voice with AI-powered voice masking technology
              </p>
            </div>
            <div className="ml-4 flex gap-2">
              <Link href="/">
                <Button variant="outline" size="sm">
                  Back to Home
                </Button>
              </Link>
              <Link href="/mini">
                <Button variant="outline" size="sm">
                  Try Mini Version
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Three Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Column 1: Combined Audio Input */}
          <div className="flex">
            <AudioInput 
              onInputAudioChange={handleInputAudioChange}
              onReferenceAudioChange={handleReferenceAudioChange}
              inputAudio={inputAudio}
              referenceAudio={referenceAudio}
              showReferenceAudio={isCustomVoiceSelected}
            />
          </div>

          {/* Column 2: Configure */}
          <div className="flex">
            <AudioConfigure 
              onGenerate={handleGenerate}
              onReset={handleReset}
              isGenerating={isGenerating}
              inputAudio={inputAudio}
              referenceAudio={referenceAudio}
              onOutputAudio={handleOutputAudio}
              onReferenceAudioChange={handleReferenceAudioChange}
              onCustomVoiceSelectionChange={handleCustomVoiceSelectionChange}
            />
          </div>

          {/* Column 3: Audio Output */}
          <div className="flex">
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