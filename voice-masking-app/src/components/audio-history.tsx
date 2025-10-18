'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Play, Pause, Download, Trash2, Mic, Upload } from 'lucide-react';
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import { AudioHistoryItem, getAudioHistory, removeAudioFromHistory, createAudioUrl, downloadAudio, formatDuration, getAudioDuration } from '@/lib/audio-utils';

interface AudioHistoryProps {
  showAll?: boolean;
  onAudioSelect?: (audioItem: AudioHistoryItem) => void;
  refreshTrigger?: number; // Add refresh trigger prop
}

export function AudioHistory({ showAll = false, onAudioSelect, refreshTrigger }: AudioHistoryProps) {
  const [history, setHistory] = useState<AudioHistoryItem[]>([]);
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const [referenceDurations, setReferenceDurations] = useState<Record<string, number>>({});
  const [outputDurations, setOutputDurations] = useState<Record<string, number>>({});

  const loadHistory = useCallback(async () => {
    const audioHistory = await getAudioHistory();
    setHistory(audioHistory);
    
    // Calculate durations for reference and output audio
    const newReferenceDurations: Record<string, number> = {};
    const newOutputDurations: Record<string, number> = {};

    for (const item of audioHistory) {
      // Calculate reference duration
      if (item.referenceBlob) {
        try {
          const duration = await getAudioDuration(item.referenceBlob);
          newReferenceDurations[item.id] = duration;
        } catch (error) {
          console.warn('Failed to calculate reference audio duration:', error);
        }
      }

      // Calculate output duration
      if (item.outputBlob) {
        try {
          const duration = await getAudioDuration(item.outputBlob);
          newOutputDurations[item.id] = duration;
        } catch (error) {
          console.warn('Failed to calculate output audio duration:', error);
        }
      }
    }

    setReferenceDurations(newReferenceDurations);
    setOutputDurations(newOutputDurations);
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Watch for refresh trigger changes
  useEffect(() => {
    if (refreshTrigger !== undefined) {
      loadHistory();
    }
  }, [refreshTrigger, loadHistory]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioElement) {
        audioElement.pause();
      }
    };
  }, [audioElement]);

  // Update relative timestamps every minute
  useEffect(() => {
    const interval = setInterval(() => {
      // Force re-render to update relative timestamps
      setHistory(prev => [...prev]);
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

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

  const handleDelete = async (id: string) => {
    await removeAudioFromHistory(id);
    loadHistory(); // Reload history after deletion
  };

  const handleSelectAudio = (audioItem: AudioHistoryItem) => {
    if (onAudioSelect) {
      onAudioSelect(audioItem);
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    
    if (isToday(date)) {
      return `Today at ${format(date, 'h:mm a')}`;
    } else if (isYesterday(date)) {
      return `Yesterday at ${format(date, 'h:mm a')}`;
    } else {
      // For older dates, show relative time
      return formatDistanceToNow(date, { addSuffix: true });
    }
  };

  const formatFullTimestamp = (timestamp: number) => {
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
                <TableHead className="px-2 sm:px-4 py-3">Type</TableHead>
                <TableHead className="px-2 sm:px-4 py-3">Date/Time</TableHead>
                <TableHead className="px-2 sm:px-4 py-3">Size</TableHead>
                <TableHead className="px-2 sm:px-4 py-3">Source Audio</TableHead>
                <TableHead className="px-2 sm:px-4 py-3">Reference Audio</TableHead>
                <TableHead className="px-2 sm:px-4 py-3">Output Audio</TableHead>
                <TableHead className="px-2 sm:px-4 py-3">Settings</TableHead>
                <TableHead className="px-2 sm:px-4 py-3">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayHistory.map((item) => {

                return (
                  <TableRow key={item.id}>
                    <TableCell className="px-2 sm:px-4 py-3">
                      <div className="flex items-center justify-center w-8 min-w-0">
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
                    <TableCell className="px-2 sm:px-4 py-3 text-sm text-muted-foreground">
                      <span title={formatFullTimestamp(item.timestamp)}>
                        {formatTimestamp(item.timestamp)}
                      </span>
                    </TableCell>
                    <TableCell className="px-2 sm:px-4 py-3 text-sm text-muted-foreground">
                      {formatFileSize(item.size)}
                    </TableCell>
                    <TableCell className="px-2 sm:px-4 py-3">
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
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
                        {/* <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDownload(item)}
                          className="h-8 w-8 p-0"
                        >
                          <Download className="h-3 w-3" />
                        </Button> */}
                        <span className="text-sm text-muted-foreground">
                          {item.duration ? formatDuration(item.duration) : '--:--'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-2 sm:px-4 py-3">
                      {item.referenceBlob ? (
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePlayPause(`${item.id}-reference`)}
                            className="h-8 w-8 p-0 hover:bg-gray-200 cursor-pointer"
                          >
                            {playingAudio === `${item.id}-reference` ? (
                              <Pause className="h-3 w-3" />
                            ) : (
                              <Play className="h-3 w-3" />
                            )}
                          </Button>
                          {/* <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDownload({ ...item, blob: item.referenceBlob! })}
                            className="h-8 w-8 p-0"
                          >
                            <Download className="h-3 w-3" />
                          </Button> */}
                          <span className="text-sm text-muted-foreground">
                            {referenceDurations[item.id] ? formatDuration(referenceDurations[item.id]) : '--:--'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">No reference</span>
                      )}
                    </TableCell>
                    <TableCell className="px-2 sm:px-4 py-3">
                      {item.outputBlob ? (
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePlayPause(`${item.id}-output`)}
                            className="h-8 w-8 p-0 hover:bg-gray-200"
                          >
                            {playingAudio === `${item.id}-output` ? (
                              <Pause className="h-3 w-3" />
                            ) : (
                              <Play className="h-3 w-3" />
                            )}
                          </Button>
                          <span className="text-sm text-muted-foreground">
                            {outputDurations[item.id] ? formatDuration(outputDurations[item.id]) : '--:--'}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownload({ ...item, blob: item.outputBlob! })}
                            className="h-8 w-8 p-0 hover:bg-gray-200 cursor-pointer"
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">No output</span>
                      )}
                    </TableCell>
                    <TableCell className="px-2 sm:px-4 py-3 text-sm">
                      {formatSettings(item.settings)}
                    </TableCell>
                    <TableCell className="px-2 sm:px-4 py-3 w-[36px] text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(item.id)}
                        className="h-6 w-6 p-[2px] text-red-500 hover:text-red-700 cursor-pointer hover:bg-gray-200"
                        aria-label="Delete"
                      >
                        <Trash2 className="h-3 w-3 align-middle" />
                      </Button>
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
