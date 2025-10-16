'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Toggle } from '@/components/ui/toggle';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { RotateCcw, Mic, MicOff, Upload, Wand2 } from 'lucide-react';
import { AudioRecorder, createAudioUrl } from '@/lib/audio-utils';
import { mockVoices } from '@/lib/mock-data';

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
}

export function AudioConfigure({ onGenerate, onReset, isGenerating }: AudioConfigureProps) {
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [isRecording, setIsRecording] = useState(false);
  const [referenceAudio, setReferenceAudio] = useState<Blob | null>(null);
  const [referenceAudioUrl, setReferenceAudioUrl] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [isAdvanced, setIsAdvanced] = useState(false);
  const [diffusionSteps, setDiffusionSteps] = useState([50]);
  const [speed, setSpeed] = useState([1.0]);
  const [stepsInput, setStepsInput] = useState('50');
  const [speedInput, setSpeedInput] = useState('1.0');
  
  const recorderRef = useRef<AudioRecorder>(new AudioRecorder());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleStartRecording = async () => {
    try {
      setIsRecording(true);
      await recorderRef.current.startRecording();
    } catch (error) {
      console.error('Recording failed:', error);
      setIsRecording(false);
    }
  };

  const handleStopRecording = async () => {
    try {
      const blob = await recorderRef.current.stopRecording();
      setReferenceAudio(blob);
      const url = createAudioUrl(blob);
      setReferenceAudioUrl(url);
      setIsRecording(false);
    } catch (error) {
      console.error('Stop recording failed:', error);
      setIsRecording(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.type === 'audio/mpeg' || file.type === 'audio/wav' || file.type === 'audio/wave')) {
      setReferenceAudio(file);
      const url = createAudioUrl(file);
      setReferenceAudioUrl(url);
      setUploadedFileName(file.name);
    } else {
      alert('Please select a valid audio file (.mp3 or .wav)');
    }
  };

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

  const handleGenerate = () => {
    if (!selectedVoice) {
      alert('Please select a voice');
      return;
    }

    onGenerate({
      voice: selectedVoice,
      referenceAudio,
      steps: diffusionSteps[0],
      speed: speed[0],
      advanced: isAdvanced,
    });
  };

  const handleReset = () => {
    setSelectedVoice('');
    setReferenceAudio(null);
    setReferenceAudioUrl(null);
    setUploadedFileName('');
    setIsAdvanced(false);
    setDiffusionSteps([50]);
    setSpeed([1.0]);
    setStepsInput('50');
    setSpeedInput('1.0');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onReset();
  };

  return (
    <Card className="w-full">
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
      <CardContent className="space-y-4">
        {/* Voice Selection */}
        <div className="space-y-2">
          <Label>Select voice</Label>
          <Select value={selectedVoice} onValueChange={setSelectedVoice}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a voice" />
            </SelectTrigger>
            <SelectContent>
              {mockVoices.map((voice) => (
                <SelectItem key={voice.id} value={voice.name}>
                  {voice.name} ({voice.gender}, {voice.accent})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Reference Audio Recording */}
        <div className="space-y-2">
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
        </div>

        {/* Reference Audio Upload */}
        <div className="space-y-2">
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
        </div>

        {/* Advanced Toggle */}
        <div className="space-y-2">
          <Label>Advanced</Label>
          <Toggle
            pressed={isAdvanced}
            onPressedChange={setIsAdvanced}
            className="w-full justify-start"
          >
            {isAdvanced ? 'Advanced Mode On' : 'Advanced Mode Off'}
          </Toggle>
        </div>

        {/* Advanced Settings Accordion */}
        <Accordion type="single" collapsible className="w-full">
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
          disabled={!selectedVoice || isGenerating}
          className="w-full"
          size="lg"
        >
          <Wand2 className="mr-2 h-4 w-4" />
          {isGenerating ? 'Generating...' : 'Generate'}
        </Button>
      </CardContent>
    </Card>
  );
}
