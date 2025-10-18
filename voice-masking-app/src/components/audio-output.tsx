'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Play, Pause, Download } from 'lucide-react';
import { createAudioUrl, downloadAudio } from '@/lib/audio-utils';

interface AudioOutputProps {
  outputAudio: Blob | null;
  isGenerating: boolean;
  progress: number;
}

export function AudioOutput({ outputAudio, isGenerating, progress }: AudioOutputProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (outputAudio) {
      const url = createAudioUrl(outputAudio);
      setAudioUrl(url);
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setAudioUrl(null);
    }
  }, [outputAudio]);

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

  const handleDownload = () => {
    if (outputAudio) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      downloadAudio(outputAudio, `voice-masked-${timestamp}.wav`);
    }
  };

  return (
    <Card className="w-full h-full flex flex-col">
      <CardHeader>
        <CardTitle>Audio Output</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 flex-1">
        {/* Progress Bar */}
        {isGenerating && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Generating audio...</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>
        )}

        {/* Audio Player */}
        {audioUrl && !isGenerating && (
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              {/* <Button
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
              </Button> */}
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

        {/* Download Button */}
        {outputAudio && !isGenerating && (
          <Button
            onClick={handleDownload}
            variant="outline"
            className="w-full"
          >
            <Download className="mr-2 h-4 w-4" />
            Download Audio
          </Button>
        )}

        {/* Placeholder when no output */}
        {!outputAudio && !isGenerating && (
          <div className="text-center text-muted-foreground py-8">
            <p>Generated audio will appear here</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
