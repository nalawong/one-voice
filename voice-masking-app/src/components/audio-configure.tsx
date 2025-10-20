'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Toggle } from '@/components/ui/toggle';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { RotateCcw, Wand2, Loader2 } from 'lucide-react';
import { AudioAPI, AudioProcessingRequest } from '@/lib/audio-api';
import { VoiceList } from './voice-list';
import { Voice } from '@/lib/voice-utils';


interface AudioConfigureProps {
  onGenerate: (settings: {
    voice: string;
    referenceAudio: Blob | null;
    steps: number;
    speed: number;
    advanced: boolean;
  }) => void;
  onReset: () => void;
  isGenerating: boolean;
  inputAudio?: Blob | null;
  referenceAudio?: Blob | null;
  onOutputAudio?: (audioBlob: Blob) => void;
  onReferenceAudioChange?: (audioBlob: Blob | null) => void;
  onCustomVoiceSelectionChange?: (isCustomSelected: boolean) => void;
}

export function AudioConfigure({ onGenerate, onReset, isGenerating, inputAudio, referenceAudio: propReferenceAudio, onOutputAudio, onReferenceAudioChange, onCustomVoiceSelectionChange }: AudioConfigureProps) {
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [selectedVoiceData, setSelectedVoiceData] = useState<Voice | null>(null);
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [diffusionSteps, setDiffusionSteps] = useState([50]);
  const [speed, setSpeed] = useState([1.0]);
  const [stepsInput, setStepsInput] = useState('50');
  const [speedInput, setSpeedInput] = useState('1.0');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Custom voice state
  const [isCustomVoiceSelected, setIsCustomVoiceSelected] = useState(false);

  const handleStepsSliderChange = (value: number[]) => {
    setDiffusionSteps(value);
    setStepsInput(value[0].toString());
  };

  const handleSpeedSliderChange = (value: number[]) => {
    setSpeed(value);
    setSpeedInput(value[0].toFixed(1));
  };

  const handleStepsInputChange = (value: string) => {
    const num = parseInt(value);
    if (!isNaN(num) && num >= 1 && num <= 200) {
      setStepsInput(value);
      setDiffusionSteps([num]);
    }
  };

  const handleSpeedInputChange = (value: string) => {
    const num = parseFloat(value);
    if (!isNaN(num) && num >= 0.5 && num <= 2.0) {
      setSpeedInput(value);
      setSpeed([num]);
    }
  };

  const handleResetSteps = () => {
    setDiffusionSteps([50]);
    setStepsInput('50');
  };

  const handleResetSpeed = () => {
    setSpeed([1.0]);
    setSpeedInput('1.0');
  };

  // Custom voice handlers
  const handleCustomVoiceSelect = () => {
    setIsCustomVoiceSelected(true);
    setSelectedVoice('Custom');
    setSelectedVoiceData(null);
    // Clear any existing reference audio when switching to custom voice
    if (onReferenceAudioChange) {
      onReferenceAudioChange(null);
    }
    if (onCustomVoiceSelectionChange) {
      onCustomVoiceSelectionChange(true);
    }
  };

  const handleGenerate = async () => {
    if (!selectedVoice) {
      alert('Please select a voice');
      return;
    }

    if (!inputAudio) {
      alert('Please provide input audio first');
      return;
    }

    // Note: Input audio saving is now handled in the parent component (page.tsx)
    
    // Call parent's onGenerate for UI state management
    onGenerate({
      voice: selectedVoice,
      referenceAudio: propReferenceAudio || null,
      steps: diffusionSteps[0],
      speed: speed[0],
      advanced: isAdvanced,
    });

    // Process audio using the API service
    setIsProcessing(true);
    
    try {
      const request: AudioProcessingRequest = {
        diffusionSteps: diffusionSteps[0],
        speed: speed[0],
        sourceAudio: inputAudio,
        referenceAudio: propReferenceAudio || undefined,
      };

      const response = await AudioAPI.processAudioAdvanced(request);

      if (response.success && response.audioBlob) {
        // Pass the output audio to the parent component
        if (onOutputAudio) {
          onOutputAudio(response.audioBlob);
        }
        console.log('Audio processed successfully');
      } else {
        throw new Error(response.error || 'Unknown error occurred');
      }
    } catch (error) {
      console.error('Error processing audio:', error);
      alert(`Error processing audio: ${error instanceof Error ? error.message : 'Unknown error occurred'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVoiceSelect = async (voice: Voice) => {
    setSelectedVoice(voice.name);
    setSelectedVoiceData(voice);
    setIsCustomVoiceSelected(false);
    
    // Notify parent that custom voice is no longer selected
    if (onCustomVoiceSelectionChange) {
      onCustomVoiceSelectionChange(false);
    }
    
    // Load the reference audio from the voice sample
    try {
      const audioUrl = `/audio-samples/${voice.sample}`;
      console.log('Loading voice sample from:', audioUrl);
      const response = await fetch(audioUrl);
      if (response.ok) {
        const audioBlob = await response.blob();
        console.log('Successfully loaded voice sample:', voice.name, 'Size:', audioBlob.size, 'bytes');
        if (onReferenceAudioChange) {
          onReferenceAudioChange(audioBlob);
        }
      } else {
        console.error('Failed to load voice sample:', response.status, response.statusText, 'URL:', audioUrl);
      }
    } catch (error) {
      console.error('Error loading voice sample:', error, 'Voice:', voice.name, 'Sample path:', voice.sample);
    }
  };

  const handleReset = () => {
    setSelectedVoice('');
    setSelectedVoiceData(null);
    setIsCustomVoiceSelected(false);
    setIsAdvanced(false);
    setDiffusionSteps([50]);
    setSpeed([1.0]);
    setStepsInput('50');
    setSpeedInput('1.0');
    if (onReferenceAudioChange) {
      onReferenceAudioChange(null);
    }
    if (onCustomVoiceSelectionChange) {
      onCustomVoiceSelectionChange(false);
    }
    onReset();
  };

  return (
    <Card className="w-full h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Configure
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="h-8 w-8 p-0"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 flex-1">
        {/* Voice Selection */}
        <div className="space-y-2">
          <Label>Select voice</Label>
          <VoiceList 
            onVoiceSelect={handleVoiceSelect}
            selectedVoice={selectedVoiceData}
            onCustomVoiceSelect={handleCustomVoiceSelect}
            isCustomVoiceSelected={isCustomVoiceSelected}
            hasReferenceAudio={!!propReferenceAudio}
          />
        </div>

        {/* Reference Audio Recording */}
        {/* <div className="space-y-2">
          <Label>Record using web browser, computer mic</Label>
          <Button
            onClick={isRecording ? handleStopRecording : handleStartRecording}
            variant={isRecording ? "destructive" : "outline"}
            className="w-full"
            disabled={!!referenceAudio}
          >
            {isRecording ? (
              <>
                <MicOff className="mr-2 h-4 w-4" />
                Stop Recording
              </>
            ) : (
              <>
                <Mic className="mr-2 h-4 w-4" />
                Start Recording
              </>
            )}
          </Button>
        </div> */}

        {/* Reference Audio Upload */}
        {/* <div className="space-y-2">
          <Label>File upload (.mp3, .wav)</Label>
          <Input
            ref={fileInputRef}
            type="file"
            accept=".mp3,.wav"
            onChange={handleFileUpload}
            disabled={isRecording}
            className="cursor-pointer"
          />
          {uploadedFileName && (
            <p className="text-sm text-muted-foreground">
              Uploaded: {uploadedFileName}
            </p>
          )}
        </div> */}

        {/* Advanced Toggle */}
        <div className="space-y-2">
          <Toggle
            pressed={isAdvanced}
            onPressedChange={setIsAdvanced}
            className={`w-full justify-center font-bold border-2 ${isAdvanced ? 'border-blue-500' : 'border-muted'}`}
          >
            {isAdvanced ? 'Advanced Mode On' : 'Advanced Mode Off'}
          </Toggle>
        </div>

        {/* Advanced Settings Accordion */}
        <Accordion type="single" collapsible className="w-full" hidden={!isAdvanced} defaultValue="advanced">
          <AccordionItem value="advanced">
            <AccordionTrigger>Advanced Settings</AccordionTrigger>
            <AccordionContent className="space-y-4">
              {/* Diffusion Steps */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Diffusion Steps</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetSteps}
                    className="h-6 w-6 p-0"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </Button>
                </div>
                <div className="space-y-2">
                  <Slider
                    value={diffusionSteps}
                    onValueChange={handleStepsSliderChange}
                    max={200}
                    min={1}
                    step={1}
                    className="w-full"
                  />
                  <div className="flex items-center space-x-2">
                    <Input
                      type="number"
                      value={stepsInput}
                      onChange={(e) => handleStepsInputChange(e.target.value)}
                      min={1}
                      max={200}
                      className="w-20"
                    />
                    <span className="text-sm text-muted-foreground">(1-200)</span>
                  </div>
                </div>
              </div>

              {/* Speed */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Speed</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResetSpeed}
                    className="h-6 w-6 p-0"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </Button>
                </div>
                <div className="space-y-2">
                  <Slider
                    value={speed}
                    onValueChange={handleSpeedSliderChange}
                    max={2.0}
                    min={0.5}
                    step={0.1}
                    className="w-full"
                  />
                  <div className="flex items-center space-x-2">
                    <Input
                      type="number"
                      value={speedInput}
                      onChange={(e) => handleSpeedInputChange(e.target.value)}
                      min={0.5}
                      max={2.0}
                      step={0.1}
                      className="w-20"
                    />
                    <span className="text-sm text-muted-foreground">(0.5x-2x)</span>
                  </div>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={!selectedVoice || isGenerating || isProcessing}
          className="w-full"
          size="lg"
        >
          {isProcessing ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Wand2 className="mr-2 h-4 w-4" />
          )}
          {isProcessing ? 'Processing...' : isGenerating ? 'Generating...' : 'Generate'}
        </Button>
      </CardContent>
    </Card>
  );
}
