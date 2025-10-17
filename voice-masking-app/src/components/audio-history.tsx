'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Play, Pause, Download, Trash2, Mic, Upload } from 'lucide-react';
import { format } from 'date-fns';
import { AudioHistoryItem, getAudioHistory, removeAudioFromHistory, createAudioUrl, downloadAudio, formatDuration } from '@/lib/audio-utils';

interface AudioHistoryProps {
  showAll?: boolean;
  onAudioSelect?: (audioItem: AudioHistoryItem) => void;
  refreshTrigger?: number; // Add refresh trigger prop
}

export function AudioHistory({ showAll = false, onAudioSelect, refreshTrigger }: AudioHistoryProps) {
  const [history, setHistory] = useState<AudioHistoryItem[]>([]);
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    loadHistory();
  }, []);

  // Watch for refresh trigger changes
  useEffect(() => {
    if (refreshTrigger !== undefined) {
      loadHistory();
    }
  }, [refreshTrigger]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioElement) {
        audioElement.pause();
      }
    };
  }, [audioElement]);

  const loadHistory = () => {
    const audioHistory = getAudioHistory();
    setHistory(audioHistory);
  };

  const displayHistory = showAll ? history : history.slice(0, 10);

  const handlePlayPause = (id: string) => {
    console.log('handlePlayPause called with id:', id, 'current playingAudio:', playingAudio);
    
    if (playingAudio === id) {
      // Pause current audio
      console.log('Pausing audio');
      if (audioElement) {
        audioElement.pause();
        setAudioElement(null);
      }
      setPlayingAudio(null);
    } else {
      // Stop any currently playing audio
      if (audioElement) {
        audioElement.pause();
      }
      
      // Parse the audio ID to get item and type
      const index = id.lastIndexOf('-');
      const itemId = id.substring(0, index);
      const audioType = id.substring(index + 1);
      const item = history.find(h => h.id === itemId);
      
      console.log('Looking for item with id:', itemId, 'found:', !!item, 'audioType:', audioType);
      
      if (!item) {
        console.error('Item not found');
        return;
      }
      
      let blobToPlay: Blob;
      if (audioType === 'source') {
        blobToPlay = item.blob;
        console.log('Playing source audio, blob size:', blobToPlay.size);
      } else if (audioType === 'reference' && item.referenceBlob) {
        blobToPlay = item.referenceBlob;
        console.log('Playing reference audio, blob size:', blobToPlay.size);
      } else if (audioType === 'output' && item.outputBlob) {
        blobToPlay = item.outputBlob;
        console.log('Playing output audio, blob size:', blobToPlay.size);
      } else {
        console.error('No valid audio to play');
        return;
      }
      
      // Create new audio element and play
      const audio = new Audio();
      const audioUrl = createAudioUrl(blobToPlay);
      console.log('Created audio URL:', audioUrl);
      audio.src = audioUrl;
      
      audio.onended = () => {
        console.log('Audio ended');
        setPlayingAudio(null);
        setAudioElement(null);
      };
      audio.onerror = (e) => {
        console.error('Error playing audio:', e);
        setPlayingAudio(null);
        setAudioElement(null);
      };
      
      console.log('Attempting to play audio...');
      audio.play().then(() => {
        console.log('Audio started playing successfully');
        setPlayingAudio(id);
        setAudioElement(audio);
      }).catch((error) => {
        console.error('Error playing audio:', error);
        setPlayingAudio(null);
        setAudioElement(null);
      });
    }
  };

  const handleDownload = (audioItem: AudioHistoryItem) => {
    const filename = `${audioItem.name.replace(/[^a-zA-Z0-9]/g, '_')}.wav`;
    downloadAudio(audioItem.blob, filename);
  };

  const handleDelete = (id: string) => {
    removeAudioFromHistory(id);
    loadHistory(); // Reload history after deletion
  };

  const handleSelectAudio = (audioItem: AudioHistoryItem) => {
    if (onAudioSelect) {
      onAudioSelect(audioItem);
    }
  };

  const formatTimestamp = (timestamp: number) => {
    return format(new Date(timestamp), 'MMM dd, yyyy HH:mm:ss');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatSettings = (settings?: AudioHistoryItem['settings']) => {
    if (!settings) return 'No settings';
    const parts = [`Voice: ${settings.voice}`];
    if (settings.advanced) {
      parts.push(`Steps: ${settings.steps}`, `Speed: ${settings.speed}x`);
    }
    return parts.join(', ');
  };

  if (history.length === 0) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Audio History</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">
            No audio files in history. Record or upload some audio to see them here.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Audio History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Date/Time</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Source Audio</TableHead>
                <TableHead>Reference Audio</TableHead>
                <TableHead>Output Audio</TableHead>
                <TableHead>Settings</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayHistory.map((item) => {

                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="flex items-center justify-center">
                        {item.type === 'recording' ? (
                          <span title="Recording">
                            <Mic className="h-4 w-4 text-blue-500 inline-block align-middle" />
                          </span>
                        ) : (
                          <span title="Upload">
                            <Upload className="h-4 w-4 text-green-500 inline-block align-middle" />
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      <button
                        onClick={() => handleSelectAudio(item)}
                        className="text-left hover:text-primary cursor-pointer"
                      >
                        {item.name}
                      </button>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatTimestamp(item.timestamp)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatFileSize(item.size)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handlePlayPause(`${item.id}-source`)}
                          className="h-8 w-8 p-0"
                        >
                          {playingAudio === `${item.id}-source` ? (
                            <Pause className="h-3 w-3" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownload(item)}
                          className="h-8 w-8 p-0"
                        >
                          <Download className="h-3 w-3" />
                        </Button>
                        <span className="text-sm text-muted-foreground">
                          {item.duration ? formatDuration(item.duration) : '--:--'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.referenceBlob ? (
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePlayPause(`${item.id}-reference`)}
                            className="h-8 w-8 p-0"
                          >
                            {playingAudio === `${item.id}-reference` ? (
                              <Pause className="h-3 w-3" />
                            ) : (
                              <Play className="h-3 w-3" />
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownload({ ...item, blob: item.referenceBlob! })}
                            className="h-8 w-8 p-0"
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                          <span className="text-sm text-muted-foreground">
                            {item.duration ? formatDuration(item.duration) : '--:--'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">No reference</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {item.outputBlob ? (
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePlayPause(`${item.id}-output`)}
                            className="h-8 w-8 p-0"
                          >
                            {playingAudio === `${item.id}-output` ? (
                              <Pause className="h-3 w-3" />
                            ) : (
                              <Play className="h-3 w-3" />
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownload({ ...item, blob: item.outputBlob! })}
                            className="h-8 w-8 p-0"
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                          <span className="text-sm text-muted-foreground">
                            {item.duration ? formatDuration(item.duration) : '--:--'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">No output</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatSettings(item.settings)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(item.id)}
                          className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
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
