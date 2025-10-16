'use client';

import { useState } from 'react';
import { AudioInput } from '@/components/audio-input';
import { AudioConfigure } from '@/components/audio-configure';
import { AudioOutput } from '@/components/audio-output';
import { GenerationHistoryComponent } from '@/components/generation-history';
import { mockHistory } from '@/lib/mock-data';
import { GenerationHistory } from '@/lib/mock-data';

export default function HomePage() {
  const [inputAudio, setInputAudio] = useState<Blob | null>(null);
  const [outputAudio, setOutputAudio] = useState<Blob | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generationHistory, setGenerationHistory] = useState<GenerationHistory[]>(mockHistory);

  const handleInputAudioChange = (audioBlob: Blob | null) => {
    setInputAudio(audioBlob);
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

      // Add to history
      const newGeneration: GenerationHistory = {
        id: Date.now().toString(),
        timestamp: new Date(),
        inputAudio: '/mock/input.mp3',
        outputAudio: '/mock/output.mp3',
        settings: {
          voice: settings.voice,
          steps: settings.steps,
          speed: settings.speed,
          advanced: settings.advanced,
        }
      };

      setGenerationHistory(prev => [newGeneration, ...prev]);
    }, 3000);
  };

  const handleReset = () => {
    setInputAudio(null);
    setOutputAudio(null);
    setIsGenerating(false);
    setProgress(0);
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
          {/* Column 1: Audio Input */}
          <div className="space-y-4">
            <AudioInput 
              onAudioChange={handleInputAudioChange}
              onReset={handleReset}
            />
          </div>

          {/* Column 2: Configure */}
          <div className="space-y-4">
            <AudioConfigure 
              onGenerate={handleGenerate}
              onReset={handleReset}
              isGenerating={isGenerating}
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

        {/* Generation History */}
        <div className="mt-8">
          <GenerationHistoryComponent 
            history={generationHistory}
            showAll={false}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t mt-16">
        <div className="container mx-auto px-4 py-6">
          <p className="text-center text-sm text-muted-foreground">
            Voice Masking - AI-Powered Voice Transformation
          </p>
        </div>
      </footer>
    </div>
  );
}