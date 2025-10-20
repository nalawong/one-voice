'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Trash2, Play, Pause, Download, RotateCcw, Mic, Upload } from 'lucide-react';
import { AudioHistoryItem, getAudioHistory, removeAudioFromHistory, createAudioUrl, downloadAudio, formatDuration, getAudioDuration, saveAudioToHistory, AudioRecorder } from '@/lib/audio-utils';
import { AudioAPI } from '@/lib/audio-api';
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns';
import Link from 'next/link';

// Mock waveform component
const MockWaveform = ({ className = "" }: { className?: string }) => {
  const bars = Array.from({ length: 50 }, (_, i) => {
    const height = Math.random() * 40 + 10;
    return (
      <div
        key={i}
        className="bg-blue-500 rounded-sm"
        style={{ height: `${height}px`, width: '3px' }}
      />
    );
  });

  
  return (
    <div className={`flex items-end gap-1 justify-center ${className}`}>
      {bars}
    </div>
  );
};

// Mock frequency chart component
const MockFrequencyChart = () => {
  const frequencies = [
    { label: '20Hz', value: 15 },
    { label: '200Hz', value: 45 },
    { label: '2kHz', value: 80 },
    { label: '20kHz', value: 25 },
  ];

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium">Frequency Breakdown</h4>
      <div className="space-y-2">
        {frequencies.map((freq) => (
          <div key={freq.label} className="flex items-center gap-2">
            <span className="text-xs w-12">{freq.label}</span>
            <div className="flex-1 bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full"
                style={{ width: `${freq.value}%` }}
              />
            </div>
            <span className="text-xs w-8">{freq.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function MiniPage() {
  // State for Audio Input section
  const [showFrequencyBreakdown, setShowFrequencyBreakdown] = useState(false);
  const [hasInputAudio, setHasInputAudio] = useState(false);
  const [inputAudio, setInputAudio] = useState<Blob | null>(null);
  const [inputAudioSource, setInputAudioSource] = useState<'recording' | 'upload' | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recorder, setRecorder] = useState<AudioRecorder | null>(null);

  // State for Configure section
  const [advanced, setAdvanced] = useState(true);
  const [timbreShift, setTimbreShift] = useState([-0.55]);
  const [voicingClarity, setVoicingClarity] = useState([1.00]);
  const [tempo, setTempo] = useState([1.05]);
  const [bass, setBass] = useState([-9.50]);
  const [treble, setTreble] = useState([10.50]);
  const [pitchShifting, setPitchShifting] = useState(false);
  const [pitchFactor, setPitchFactor] = useState([1.20]);
  const [pitchQuality, setPitchQuality] = useState('High');
  const [noiseReduction, setNoiseReduction] = useState(false);

  // State for Audio Output section
  const [progress, setProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasOutputAudio, setHasOutputAudio] = useState(false);
  const [outputAudio, setOutputAudio] = useState<Blob | null>(null);

  // State for Audio History
  const [history, setHistory] = useState<AudioHistoryItem[]>([]);
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);
  const [outputDurations, setOutputDurations] = useState<Record<string, number>>({});
  const [inputDurations, setInputDurations] = useState<Record<string, number>>({});
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(0);
  const [currentHistoryId, setCurrentHistoryId] = useState<string | null>(null);

  // Load audio history
  const loadHistory = useCallback(async () => {
    const audioHistory = await getAudioHistory();
    setHistory(audioHistory);
    
    // Calculate durations for input and output audio
    const newInputDurations: Record<string, number> = {};
    const newOutputDurations: Record<string, number> = {};

    for (const item of audioHistory) {
      // Calculate input duration
      if (item.blob) {
        try {
          const duration = await getAudioDuration(item.blob);
          newInputDurations[item.id] = duration;
        } catch (error) {
          console.warn('Failed to calculate input audio duration:', error);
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

    setInputDurations(newInputDurations);
    setOutputDurations(newOutputDurations);
  }, []);

  // Load history on component mount and when refresh trigger changes
  useEffect(() => {
    loadHistory();
  }, [loadHistory, historyRefreshTrigger]);

  const handleGenerate = async () => {
    if (!inputAudio) {
      alert('Please provide input audio first');
      return;
    }

    // Save input audio to history (only if we don't already have a current history ID)
    if (inputAudio && !currentHistoryId) {
      console.log('Creating new history item for input audio');
      const audioSettings = {
        voice: 'default',
        steps: 50,
        speed: 1.0,
        advanced,
        timbreShift: timbreShift[0],
        voicingClarity: voicingClarity[0],
        tempo: tempo[0],
        bass: bass[0],
        treble: treble[0],
        pitchShifting,
        pitchFactor: pitchFactor[0],
        pitchQuality,
        noiseReduction
      };
      const historyItem = await saveAudioToHistory(inputAudio, inputAudioSource || 'recording', undefined, audioSettings);
      console.log('Created history item with ID:', historyItem.id);
      setCurrentHistoryId(historyItem.id);
    }

    // Trigger history refresh after a short delay to allow audio to be saved
    setTimeout(() => {
      setHistoryRefreshTrigger(prev => prev + 1);
    }, 100);

    setIsProcessing(true);
    setProgress(0);

    try {
      // Check if backend is available
      const isBackendHealthy = await AudioAPI.healthCheck();
      if (!isBackendHealthy) {
        throw new Error('Backend server is not available. Please make sure the backend is running on port 8000.');
      }

      // Simulate progress for UI feedback
      const progressInterval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 80) { // Stop at 80% to wait for actual API response
            clearInterval(progressInterval);
            return 80;
          }
          return prev + Math.random() * 15;
        });
      }, 200);

      // Always use lite processing for mini page
      const pitchShiftSteps = Math.round(pitchShifting ? 12 * Math.log2(pitchFactor[0]) : 0); // Convert pitch factor to semitones
      const formantShiftFactor = timbreShift[0]; // Use timbre shift as formant shift
      const tempoValue = tempo[0];
      
      const response = await AudioAPI.processAudioLite(
        pitchShiftSteps,
        formantShiftFactor,
        tempoValue,
        inputAudio
      );

      // Clear progress interval
      clearInterval(progressInterval);

      if (response.success && response.audioBlob) {
        setProgress(100);
        
        // Save output audio to history
        try {
          if (currentHistoryId) {
            console.log('Saving output audio to history with ID:', currentHistoryId);
            // We need to import the update function
            const { updateAudioHistoryWithOutput } = await import('@/lib/audio-utils');
            await updateAudioHistoryWithOutput(currentHistoryId, response.audioBlob);
            console.log('Successfully saved output audio to history with currentHistoryId');
          } else {
            console.log('No currentHistoryId, saving to most recent history item');
            const { updateMostRecentHistoryWithOutput } = await import('@/lib/audio-utils');
            await updateMostRecentHistoryWithOutput(response.audioBlob);
            console.log('Successfully saved output audio to most recent history item');
          }
          
          // Trigger history refresh
          setTimeout(() => {
            setHistoryRefreshTrigger(prev => prev + 1);
          }, 100);
        } catch (error) {
          console.error('Error saving output audio to history:', error);
        }
        
        setHasOutputAudio(true);
        setOutputAudio(response.audioBlob);
      } else {
        throw new Error(response.error || 'Audio processing failed');
      }
    } catch (error) {
      console.error('Error processing audio:', error);
      alert(`Error processing audio: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsProcessing(false);
    }
  };


  const handleReset = () => {
    setShowFrequencyBreakdown(false);
    setHasInputAudio(false);
    setInputAudio(null);
    setInputAudioSource(null);
    setIsRecording(false);
    if (recorder) {
      recorder.stopRecording().catch(console.error);
    }
    setRecorder(null);
    setAdvanced(true);
    setTimbreShift([-0.55]);
    setVoicingClarity([1.00]);
    setTempo([1.05]);
    setBass([-9.50]);
    setTreble([10.50]);
    setPitchShifting(false);
    setPitchFactor([1.20]);
    setPitchQuality('High');
    setNoiseReduction(false);
    setProgress(0);
    setIsProcessing(false);
    setIsPlaying(false);
    setHasOutputAudio(false);
    setOutputAudio(null);
    setCurrentHistoryId(null);
  };

  const handleInputAudioChange = (audioBlob: Blob | null, source: 'recording' | 'upload' | null) => {
    console.log('Input audio changed, clearing current history ID. Previous currentHistoryId:', currentHistoryId, 'isProcessing:', isProcessing, 'source:', source);
    setInputAudio(audioBlob);
    setInputAudioSource(source);
    setHasInputAudio(!!audioBlob);
    // Only clear current history ID when input audio changes if we're not currently processing
    if (!isProcessing) {
      setCurrentHistoryId(null);
    } else {
      console.log('Not clearing currentHistoryId because we are currently processing');
    }
  };

  const handleStartRecording = async () => {
    try {
      const newRecorder = new AudioRecorder();
      await newRecorder.startRecording();
      setRecorder(newRecorder);
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Failed to start recording. Please check microphone permissions.');
    }
  };

  const handleStopRecording = async () => {
    if (recorder) {
      try {
        const audioBlob = await recorder.stopRecording();
        handleInputAudioChange(audioBlob, 'recording');
        setRecorder(null);
        setIsRecording(false);
      } catch (error) {
        console.error('Error stopping recording:', error);
        alert('Failed to stop recording.');
      }
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const audioBlob = new Blob([file], { type: file.type });
      handleInputAudioChange(audioBlob, 'upload');
    }
  };

  // Audio playback functionality
  const handlePlayAudio = async (audioBlob: Blob, audioId: string) => {
    if (playingAudio === audioId) {
      // Stop current audio
      if (audioElement) {
        audioElement.pause();
        audioElement.currentTime = 0;
      }
      setPlayingAudio(null);
      setAudioElement(null);
    } else {
      // Stop any currently playing audio
      if (audioElement) {
        audioElement.pause();
        audioElement.currentTime = 0;
      }

      // Create new audio element
      const url = createAudioUrl(audioBlob);
      const newAudioElement = new Audio(url);
      
      newAudioElement.onended = () => {
        setPlayingAudio(null);
        setAudioElement(null);
      };

      newAudioElement.onerror = () => {
        console.error('Error playing audio');
        setPlayingAudio(null);
        setAudioElement(null);
      };

      setAudioElement(newAudioElement);
      setPlayingAudio(audioId);
      await newAudioElement.play();
    }
  };

  const handleDownloadAudio = async (audioBlob: Blob, filename: string) => {
    try {
      await downloadAudio(audioBlob, filename);
    } catch (error) {
      console.error('Error downloading audio:', error);
    }
  };

  const handleRemoveFromHistory = async (id: string) => {
    try {
      await removeAudioFromHistory(id);
      setHistoryRefreshTrigger(prev => prev + 1);
    } catch (error) {
      console.error('Error removing audio from history:', error);
    }
  };

  const handlePlayOutputAudio = async () => {
    if (!outputAudio) return;

    if (isPlaying) {
      // Stop current audio
      if (audioElement) {
        audioElement.pause();
        audioElement.currentTime = 0;
      }
      setIsPlaying(false);
      setAudioElement(null);
    } else {
      // Stop any currently playing audio
      if (audioElement) {
        audioElement.pause();
        audioElement.currentTime = 0;
      }

      // Create new audio element
      const url = createAudioUrl(outputAudio);
      const newAudioElement = new Audio(url);
      
      newAudioElement.onended = () => {
        setIsPlaying(false);
        setAudioElement(null);
      };

      newAudioElement.onerror = () => {
        console.error('Error playing audio');
        setIsPlaying(false);
        setAudioElement(null);
      };

      setAudioElement(newAudioElement);
      setIsPlaying(true);
      await newAudioElement.play();
    }
  };

  const handleDownloadOutputAudio = async () => {
    if (!outputAudio) return;
    
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `output_${timestamp}.wav`;
      await downloadAudio(outputAudio, filename);
    } catch (error) {
      console.error('Error downloading output audio:', error);
    }
  };


  // Format settings for display
  const formatSettings = (settings: Record<string, unknown>) => {
    const parts = [];
    
    if (typeof settings.timbreShift === 'number') {
      parts.push(`Timbre: ${settings.timbreShift.toFixed(2)}`);
    }
    if (typeof settings.voicingClarity === 'number') {
      parts.push(`Clarity: ${settings.voicingClarity.toFixed(2)}`);
    }
    if (typeof settings.tempo === 'number') {
      parts.push(`Tempo: ${settings.tempo.toFixed(2)}`);
    }
    if (settings.pitchShifting && typeof settings.pitchFactor === 'number') {
      parts.push(`Pitch: ${settings.pitchFactor.toFixed(2)}x`);
    }
    if (settings.noiseReduction) {
      parts.push('Noise Reduction');
    }
    
    return parts.join(', ');
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-between items-center mb-4">
            <Link href="/pro">
              <Button variant="outline" size="sm">
                ← Back to Pro Version
              </Button>
            </Link>
            <div className="flex-1">
              <h1 className="text-4xl font-bold">
                One Voice
                <span className="ml-2 text-sm font-semibold text-red-600 border-2 border-red-600 rounded-md px-2 py-1">MINI</span>
              </h1>
              <p className="text-muted-foreground">
                Transform your voice with advanced audio processing
              </p>
            </div>
            <div className="w-32"></div> {/* Spacer for centering */}
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Audio Input Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Audio Input
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleReset}
                  className="h-8 w-8 p-0"
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={isRecording ? handleStopRecording : handleStartRecording}
                  disabled={isProcessing}
                >
                  {isRecording ? (
                    <>
                      <Pause className="h-4 w-4 mr-2" />
                      Stop Recording
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4 mr-2" />
                      Record from Mic
                    </>
                  )}
                </Button>
                <div>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="audio-upload"
                    disabled={isProcessing}
                  />
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => document.getElementById('audio-upload')?.click()}
                    disabled={isProcessing}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload File
                  </Button>
                </div>
              </div>
              
              {hasInputAudio ? (
                <>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Audio Player</p>
                    <MockWaveform className="h-16 bg-gray-100 rounded p-2" />
                  </div>

                  <div className="flex items-center justify-between">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowFrequencyBreakdown(!showFrequencyBreakdown)}
                    >
                      {showFrequencyBreakdown ? 'Hide' : 'Show'} Frequency Breakdown
                    </Button>
                  </div>

                  {showFrequencyBreakdown && (
                    <div className="pt-4 border-t">
                      <MockFrequencyChart />
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  <p>Record or upload audio to begin</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Configure Section */}
          <Card>
            <CardHeader>
              <CardTitle>Configure</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <Accordion type="multiple" defaultValue={["anonymisation", "effects", "pitch", "noise"]} className="w-full space-y-2">
                  <AccordionItem value="anonymisation">
                    <AccordionTrigger>Anonymisation Controls</AccordionTrigger>
                    <AccordionContent className="space-y-3 py-2">
                      <div className="space-y-3 py-1">
                        <label className="text-sm font-medium block mb-2">
                          Timbre Shift: {timbreShift[0].toFixed(2)}
                        </label>
                        <Slider
                          value={timbreShift}
                          onValueChange={setTimbreShift}
                          min={-1.00}
                          max={1.00}
                          step={0.01}
                          className="w-full"
                        />
                      </div>
                      
                      <div className="space-y-3 py-1">
                        <label className="text-sm font-medium block mb-2">
                          Voicing Clarity: {voicingClarity[0].toFixed(2)}
                        </label>
                        <Slider
                          value={voicingClarity}
                          onValueChange={setVoicingClarity}
                          min={0.00}
                          max={1.00}
                          step={0.01}
                          className="w-full"
                        />
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="effects">
                    <AccordionTrigger>Audio Effects</AccordionTrigger>
                    <AccordionContent className="space-y-3 py-2">
                      <div className="space-y-3 py-1">
                        <label className="text-sm font-medium block mb-2">
                          Tempo: {tempo[0].toFixed(2)}
                        </label>
                        <Slider
                          value={tempo}
                          onValueChange={setTempo}
                          min={0}
                          max={3}
                          step={0.01}
                          className="w-full"
                        />
                      </div>
                      
                      <div className="space-y-3 py-1">
                        <label className="text-sm font-medium block mb-2">
                          Bass (dB): {bass[0].toFixed(2)}
                        </label>
                        <Slider
                          value={bass}
                          onValueChange={setBass}
                          min={-10.00}
                          max={10.00}
                          step={0.01}
                          className="w-full"
                        />
                      </div>
                      
                      <div className="space-y-3 py-1">
                        <label className="text-sm font-medium block mb-2">
                          Treble (dB): {treble[0].toFixed(2)}
                        </label>
                        <Slider
                          value={treble}
                          onValueChange={setTreble}
                          min={0}
                          max={12.00}
                          step={0.01}
                          className="w-full"
                        />
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="pitch">
                    <AccordionTrigger>Pitch Shifting</AccordionTrigger>
                    <AccordionContent className="space-y-3 py-2">
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-medium">Enable</label>
                        <Button
                          variant={pitchShifting ? "default" : "outline"}
                          size="sm"
                          onClick={() => setPitchShifting(!pitchShifting)}
                        >
                          {pitchShifting ? "On" : "Off"}
                        </Button>
                      </div>
                      
                      {pitchShifting && (
                        <div className="space-y-3">
                          <div className="space-y-3 py-1">
                            <label className="text-sm font-medium block mb-2">
                              Pitch Factor: {pitchFactor[0].toFixed(2)}
                            </label>
                            <Slider
                              value={pitchFactor}
                              onValueChange={setPitchFactor}
                              min={0}
                              max={2.00}
                              step={0.01}
                              className="w-full"
                            />
                          </div>
                          
                          <div className="space-y-3 py-1">
                            <label className="text-sm font-medium block mb-2">Pitch Shift Quality</label>
                            <Select value={pitchQuality} onValueChange={setPitchQuality}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="High">High</SelectItem>
                                <SelectItem value="Fast">Fast</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="noise">
                    <AccordionTrigger>Noise Reduction</AccordionTrigger>
                    <AccordionContent className="space-y-3 py-2">
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-medium">Enable</label>
                        <Button
                          variant={noiseReduction ? "default" : "outline"}
                          size="sm"
                          onClick={() => setNoiseReduction(!noiseReduction)}
                        >
                          {noiseReduction ? "On" : "Off"}
                        </Button>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>

              <Button 
                onClick={handleGenerate} 
                disabled={isProcessing}
                className="w-full"
              >
                {isProcessing ? 'Processing...' : 'Generate'}
              </Button>
            </CardContent>
          </Card>

          {/* Audio Output Section */}
          <Card>
            <CardHeader>
              <CardTitle>Audio Output</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isProcessing && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Processing...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="w-full" />
                </div>
              )}
              
              {hasOutputAudio && (
                <>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Audio Player</p>
                    <MockWaveform className="h-16 bg-gray-100 rounded p-2" />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handlePlayOutputAudio}
                      className="flex-1 cursor-pointer"
                    >
                      {isPlaying ? <Pause className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />}
                      {isPlaying ? 'Pause' : 'Play'}
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handleDownloadOutputAudio}
                      className="cursor-pointer"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </>
              )}
              
              {!hasOutputAudio && !isProcessing && (
                <div className="text-center text-muted-foreground py-8">
                  <p>Generated audio will appear here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Past Generations Section */}
        <Card>
          <CardHeader>
            <CardTitle>Past Generations</CardTitle>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <p>No audio history yet. Generate some audio to see it here!</p>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Input</TableHead>
                      <TableHead>Output</TableHead>
                      <TableHead>Settings</TableHead>
                      <TableHead>Output</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.slice(0, 5).map((item) => {
                      const formatDate = (timestamp: number) => {
                        const date = new Date(timestamp);
                        if (isToday(date)) {
                          return `Today, ${format(date, 'HH:mm')}`;
                        } else if (isYesterday(date)) {
                          return `Yesterday, ${format(date, 'HH:mm')}`;
                        } else {
                          return format(date, 'MMM d, HH:mm');
                        }
                      };

                      const inputDuration = item.blob ? formatDuration(inputDurations[item.id] || 0) : 'N/A';
                      const outputDuration = item.outputBlob ? formatDuration(outputDurations[item.id] || 0) : 'N/A';

                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{formatDate(item.timestamp)}</div>
                              <div className="text-sm text-muted-foreground">
                                {formatDistanceToNow(new Date(item.timestamp), { addSuffix: true })}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono">{inputDuration}</TableCell>
                          <TableCell className="font-mono">{outputDuration}</TableCell>
                          <TableCell className="text-sm">
                            {item.settings ? formatSettings(item.settings) : 'Default settings'}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {/* {item.blob && (
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handlePlayAudio(item.blob!, `input-${item.id}`)}
                                >
                                  {playingAudio === `input-${item.id}` ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                                </Button>
                              )} */}
                              {item.outputBlob && (
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handlePlayAudio(item.outputBlob!, `output-${item.id}`)}
                                >
                                  {playingAudio === `output-${item.id}` ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                                </Button>
                              )}
                              {/* {item.blob && (
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  className="hover:bg-gray-200 cursor-pointer"
                                  onClick={() => handleDownloadAudio(item.blob!, `input-${item.id}.wav`)}
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                              )} */}
                              {item.outputBlob && (
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  className="hover:bg-gray-200 cursor-pointer"
                                  onClick={() => handleDownloadAudio(item.outputBlob!, `output-${item.id}.wav`)}
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                              )}
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="hover:bg-gray-200 cursor-pointer"
                                onClick={() => handleRemoveFromHistory(item.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
            
            {history.length > 5 && (
              <div className="mt-4 text-center">
                <Link href="/history">
                  <Button variant="link">Show More ({history.length - 5} more)</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
