'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RotateCcw, Mic, MicOff } from 'lucide-react';
import { AudioRecorder, createAudioUrl } from '@/lib/audio-utils';

interface AudioInputProps {
  onInputAudioChange: (audioBlob: Blob | null, source: 'recording' | 'upload' | null) => void;
  onReferenceAudioChange: (audioBlob: Blob | null) => void;
  inputAudio?: Blob | null;
  referenceAudio?: Blob | null;
  showReferenceAudio?: boolean;
}

export function AudioInput({ onInputAudioChange, onReferenceAudioChange, inputAudio, referenceAudio, showReferenceAudio = false }: AudioInputProps) {
  const [isRecordingInput, setIsRecordingInput] = useState(false);
  const [isRecordingReference, setIsRecordingReference] = useState(false);
  const [inputAudioUrl, setInputAudioUrl] = useState<string | null>(null);
  const [referenceAudioUrl, setReferenceAudioUrl] = useState<string | null>(null);
  const [inputUploadedFileName, setInputUploadedFileName] = useState<string>('');
  const [referenceUploadedFileName, setReferenceUploadedFileName] = useState<string>('');
  const [inputSource, setInputSource] = useState<'recording' | 'upload' | null>(null);
  
  const inputAudioRef = useRef<HTMLAudioElement>(null);
  const referenceAudioRef = useRef<HTMLAudioElement>(null);
  const inputRecorderRef = useRef<AudioRecorder>(new AudioRecorder());
  const referenceRecorderRef = useRef<AudioRecorder>(new AudioRecorder());
  const inputFileInputRef = useRef<HTMLInputElement>(null);
  const referenceFileInputRef = useRef<HTMLInputElement>(null);

  const handleStartRecordingInput = async () => {
    try {
      setIsRecordingInput(true);
      await inputRecorderRef.current.startRecording();
    } catch (error) {
      console.error('Recording failed:', error);
      setIsRecordingInput(false);
    }
  };

  const handleStopRecordingInput = async () => {
    try {
      const blob = await inputRecorderRef.current.stopRecording();
      const url = createAudioUrl(blob);
      setInputAudioUrl(url);
      setInputSource('recording');
      onInputAudioChange(blob, 'recording');
      setIsRecordingInput(false);
    } catch (error) {
      console.error('Stop recording failed:', error);
      setIsRecordingInput(false);
    }
  };

  const handleStartRecordingReference = async () => {
    try {
      setIsRecordingReference(true);
      await referenceRecorderRef.current.startRecording();
    } catch (error) {
      console.error('Recording failed:', error);
      setIsRecordingReference(false);
    }
  };

  const handleStopRecordingReference = async () => {
    try {
      const blob = await referenceRecorderRef.current.stopRecording();
      const url = createAudioUrl(blob);
      setReferenceAudioUrl(url);
      onReferenceAudioChange(blob);
      setIsRecordingReference(false);
    } catch (error) {
      console.error('Stop recording failed:', error);
      setIsRecordingReference(false);
    }
  };

  const handleInputFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.type === 'audio/mpeg' || file.type === 'audio/wav' || file.type === 'audio/wave')) {
      const url = createAudioUrl(file);
      setInputAudioUrl(url);
      setInputUploadedFileName(file.name);
      setInputSource('upload');
      onInputAudioChange(file, 'upload');
    } else {
      alert('Please select a valid audio file (.mp3 or .wav)');
    }
  };

  const handleReferenceFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.type === 'audio/mpeg' || file.type === 'audio/wav' || file.type === 'audio/wave')) {
      const url = createAudioUrl(file);
      setReferenceAudioUrl(url);
      setReferenceUploadedFileName(file.name);
      onReferenceAudioChange(file);
    } else {
      alert('Please select a valid audio file (.mp3 or .wav)');
    }
  };



  const handleResetInput = () => {
    setInputAudioUrl(null);
    setInputUploadedFileName('');
    setInputSource(null);
    if (inputAudioRef.current) {
      inputAudioRef.current.pause();
      inputAudioRef.current.currentTime = 0;
    }
    if (inputFileInputRef.current) {
      inputFileInputRef.current.value = '';
    }
    onInputAudioChange(null, null);
  };

  const handleResetReference = () => {
    setReferenceAudioUrl(null);
    setReferenceUploadedFileName('');
    if (referenceAudioRef.current) {
      referenceAudioRef.current.pause();
      referenceAudioRef.current.currentTime = 0;
    }
    if (referenceFileInputRef.current) {
      referenceFileInputRef.current.value = '';
    }
    onReferenceAudioChange(null);
  };


  return (
    <Card className="w-full h-full flex flex-col">
      <CardContent className="space-y-6 flex-1">
        {/* Input Audio Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Input Audio</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetInput}
              className="h-6 w-6 p-0"
            >
              <RotateCcw className="h-3 w-3" />
            </Button>
          </div>
          
          {/* Record Button */}
          <div className="space-y-2">
            <Label>Record using web browser, device mic</Label>
            <Button
              onClick={isRecordingInput ? handleStopRecordingInput : handleStartRecordingInput}
              variant={isRecordingInput ? "destructive" : "default"}
              className="w-full"
              disabled={!!inputAudio}
            >
              {isRecordingInput ? (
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

          {/* File Upload */}
          <div className="space-y-2">
            <Label>File upload (.mp3, .wav)</Label>
            <div className="flex items-center space-x-2">
              <Input
                ref={inputFileInputRef}
                type="file"
                accept=".mp3,.wav"
                onChange={handleInputFileUpload}
                disabled={isRecordingInput}
                className="cursor-pointer"
              />
              {inputSource === 'upload' && inputUploadedFileName && (
                <span className="text-sm text-muted-foreground flex-shrink-0">
                  {inputUploadedFileName}
                </span>
              )}
            </div>
          </div>

          {/* Audio Player */}
          {inputAudioUrl && (
            <div className="space-y-2">
              <Label>Audio Player</Label>
              <audio
                ref={inputAudioRef}
                src={inputAudioUrl}
                className="w-full"
                controls
              />
            </div>
          )}
        </div>
        
        {/* Reference Audio Section - Only show when custom voice is selected */}
        {showReferenceAudio && (
          <>
            <hr className="my-6 border-t border-gray-300 dark:border-gray-700" />
            <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Reference Audio</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetReference}
              className="h-6 w-6 p-0"
            >
              <RotateCcw className="h-3 w-3" />
            </Button>
          </div>
          
          {/* Record Button */}
          <div className="space-y-2">
            <Label>Record using web browser, device mic</Label>
            <Button
              onClick={isRecordingReference ? handleStopRecordingReference : handleStartRecordingReference}
              variant={isRecordingReference ? "destructive" : "default"}
              className="w-full"
              disabled={!!referenceAudio}
            >
              {isRecordingReference ? (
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

          {/* File Upload */}
          <div className="space-y-2">
            <Label>File upload (.mp3, .wav)</Label>
            <Input
              ref={referenceFileInputRef}
              type="file"
              accept=".mp3,.wav"
              onChange={handleReferenceFileUpload}
              disabled={isRecordingReference}
              className="cursor-pointer"
            />
            {referenceUploadedFileName && (
              <p className="text-sm text-muted-foreground">
                Uploaded: {referenceUploadedFileName}
              </p>
            )}
          </div>

          {/* Audio Player */}
          {referenceAudioUrl && (
            <div className="space-y-2">
              <Label>Audio Player</Label>
              <audio
                ref={referenceAudioRef}
                src={referenceAudioUrl}
                className="w-full"
                controls
              />
            </div>
          )}
        </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
