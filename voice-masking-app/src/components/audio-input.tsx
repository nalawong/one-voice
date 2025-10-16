'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RotateCcw, Mic, MicOff, Upload, Play, Pause } from 'lucide-react';
import { AudioRecorder, createAudioUrl } from '@/lib/audio-utils';

interface AudioInputProps {
  onAudioChange: (audioBlob: Blob | null) => void;
  onReset: () => void;
}

export function AudioInput({ onAudioChange, onReset }: AudioInputProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  
  const audioRef = useRef<HTMLAudioElement>(null);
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
      setAudioBlob(blob);
      const url = createAudioUrl(blob);
      setAudioUrl(url);
      onAudioChange(blob);
      setIsRecording(false);
    } catch (error) {
      console.error('Stop recording failed:', error);
      setIsRecording(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.type === 'audio/mpeg' || file.type === 'audio/wav' || file.type === 'audio/wave')) {
      setAudioBlob(file);
      const url = createAudioUrl(file);
      setAudioUrl(url);
      setUploadedFileName(file.name);
      onAudioChange(file);
    } else {
      alert('Please select a valid audio file (.mp3 or .wav)');
    }
  };

  const handlePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  const handleReset = () => {
    setAudioBlob(null);
    setAudioUrl(null);
    setIsPlaying(false);
    setUploadedFileName('');
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onAudioChange(null);
    onReset();
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Audio Input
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
        {/* Record Button */}
        <div className="space-y-2">
          <Label>Record using web browser, device mic</Label>
          <Button
            onClick={isRecording ? handleStopRecording : handleStartRecording}
            variant={isRecording ? "destructive" : "default"}
            className="w-full"
            disabled={!!audioBlob}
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

        {/* File Upload */}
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

        {/* Audio Player */}
        {audioUrl && (
          <div className="space-y-2">
            <Label>Audio Player</Label>
            <div className="flex items-center space-x-2">
              <Button
                onClick={handlePlayPause}
                variant="outline"
                size="sm"
                className="h-10 w-10 p-0"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </Button>
              <audio
                ref={audioRef}
                src={audioUrl}
                onEnded={handleAudioEnded}
                className="flex-1"
                controls
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
