'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Play, Pause, Download } from 'lucide-react';
import { format } from 'date-fns';
import { GenerationHistory } from '@/lib/mock-data';
import { createAudioUrl, downloadAudio } from '@/lib/audio-utils';

interface GenerationHistoryProps {
  history: GenerationHistory[];
  showAll?: boolean;
}

export function GenerationHistoryComponent({ history, showAll = false }: GenerationHistoryProps) {
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [playingType, setPlayingType] = useState<'input' | 'output' | null>(null);

  const displayHistory = showAll ? history : history.slice(0, 10);

  const handlePlayPause = (id: string, type: 'input' | 'output') => {
    const audioKey = `${id}-${type}`;
    
    if (playingAudio === audioKey) {
      // Stop current audio
      setPlayingAudio(null);
      setPlayingType(null);
    } else {
      // Play new audio
      setPlayingAudio(audioKey);
      setPlayingType(type);
    }
  };

  const handleDownload = (audioPath: string, id: string) => {
    // Create a mock blob for download (in real app, this would be the actual audio file)
    const mockBlob = new Blob(['Mock audio content'], { type: 'audio/wav' });
    downloadAudio(mockBlob, `generation-${id}.wav`);
  };

  const formatTimestamp = (date: Date) => {
    return format(date, 'MMM dd, yyyy HH:mm:ss');
  };

  const formatSettings = (settings: GenerationHistory['settings']) => {
    const parts = [`Voice: ${settings.voice}`];
    if (settings.advanced) {
      parts.push(`Steps: ${settings.steps}`, `Speed: ${settings.speed}x`);
    }
    return parts.join(', ');
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Generation History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date/Time (GMT+8)</TableHead>
                <TableHead>Input</TableHead>
                <TableHead>Output</TableHead>
                <TableHead>Settings Used</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayHistory.map((item) => {
                const inputAudioKey = `${item.id}-input`;
                const outputAudioKey = `${item.id}-output`;
                const isInputPlaying = playingAudio === inputAudioKey;
                const isOutputPlaying = playingAudio === outputAudioKey;

                return (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {formatTimestamp(item.timestamp)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePlayPause(item.id, 'input')}
                          className="h-8 w-8 p-0"
                        >
                          {isInputPlaying ? (
                            <Pause className="h-3 w-3" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                        </Button>
                        <span className="text-sm text-muted-foreground">0:15</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePlayPause(item.id, 'output')}
                          className="h-8 w-8 p-0"
                        >
                          {isOutputPlaying ? (
                            <Pause className="h-3 w-3" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownload(item.outputAudio, item.id)}
                          className="h-8 w-8 p-0"
                        >
                          <Download className="h-3 w-3" />
                        </Button>
                        <span className="text-sm text-muted-foreground">0:15</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatSettings(item.settings)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {!showAll && history.length > 10 && (
          <div className="mt-4 text-center">
            <Button variant="link" asChild>
              <a href="/history">Show more</a>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
