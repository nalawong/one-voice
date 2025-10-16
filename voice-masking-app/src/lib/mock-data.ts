export interface Voice {
  id: string;
  name: string;
  gender: string;
  accent?: string;
}

export interface GenerationSettings {
  voice: string;
  steps: number;
  speed: number;
  advanced: boolean;
}

export interface GenerationHistory {
  id: string;
  timestamp: Date;
  inputAudio: string;
  outputAudio: string;
  settings: GenerationSettings;
}

// Mock voice options from CSV
export const mockVoices: Voice[] = [
  { id: '1', name: 'Voice A', gender: 'Male', accent: 'American' },
  { id: '2', name: 'Voice B', gender: 'Female', accent: 'British' },
  { id: '3', name: 'Voice C', gender: 'Male', accent: 'Australian' },
  { id: '4', name: 'Voice D', gender: 'Female', accent: 'Canadian' },
  { id: '5', name: 'Voice E', gender: 'Male', accent: 'Irish' },
  { id: '6', name: 'Voice F', gender: 'Female', accent: 'Scottish' },
  { id: '7', name: 'Voice G', gender: 'Male', accent: 'South African' },
  { id: '8', name: 'Voice H', gender: 'Female', accent: 'New Zealand' },
];

// Mock generation history
export const mockHistory: GenerationHistory[] = [
  {
    id: '1',
    timestamp: new Date('2024-01-15T10:30:00+08:00'),
    inputAudio: '/mock/input1.mp3',
    outputAudio: '/mock/output1.mp3',
    settings: { voice: 'Voice A', steps: 50, speed: 1.0, advanced: false }
  },
  {
    id: '2',
    timestamp: new Date('2024-01-15T09:15:00+08:00'),
    inputAudio: '/mock/input2.mp3',
    outputAudio: '/mock/output2.mp3',
    settings: { voice: 'Voice B', steps: 75, speed: 1.2, advanced: true }
  },
  {
    id: '3',
    timestamp: new Date('2024-01-15T08:45:00+08:00'),
    inputAudio: '/mock/input3.mp3',
    outputAudio: '/mock/output3.mp3',
    settings: { voice: 'Voice C', steps: 30, speed: 0.8, advanced: true }
  },
  {
    id: '4',
    timestamp: new Date('2024-01-14T16:20:00+08:00'),
    inputAudio: '/mock/input4.mp3',
    outputAudio: '/mock/output4.mp3',
    settings: { voice: 'Voice D', steps: 100, speed: 1.5, advanced: true }
  },
  {
    id: '5',
    timestamp: new Date('2024-01-14T14:10:00+08:00'),
    inputAudio: '/mock/input5.mp3',
    outputAudio: '/mock/output5.mp3',
    settings: { voice: 'Voice E', steps: 50, speed: 1.0, advanced: false }
  },
  {
    id: '6',
    timestamp: new Date('2024-01-14T11:30:00+08:00'),
    inputAudio: '/mock/input6.mp3',
    outputAudio: '/mock/output6.mp3',
    settings: { voice: 'Voice F', steps: 80, speed: 1.1, advanced: true }
  },
  {
    id: '7',
    timestamp: new Date('2024-01-13T17:45:00+08:00'),
    inputAudio: '/mock/input7.mp3',
    outputAudio: '/mock/output7.mp3',
    settings: { voice: 'Voice G', steps: 60, speed: 0.9, advanced: true }
  },
  {
    id: '8',
    timestamp: new Date('2024-01-13T15:20:00+08:00'),
    inputAudio: '/mock/input8.mp3',
    outputAudio: '/mock/output8.mp3',
    settings: { voice: 'Voice H', steps: 40, speed: 1.3, advanced: true }
  },
  {
    id: '9',
    timestamp: new Date('2024-01-13T13:15:00+08:00'),
    inputAudio: '/mock/input9.mp3',
    outputAudio: '/mock/output9.mp3',
    settings: { voice: 'Voice A', steps: 70, speed: 1.0, advanced: false }
  },
  {
    id: '10',
    timestamp: new Date('2024-01-13T10:00:00+08:00'),
    inputAudio: '/mock/input10.mp3',
    outputAudio: '/mock/output10.mp3',
    settings: { voice: 'Voice B', steps: 90, speed: 1.4, advanced: true }
  },
  {
    id: '11',
    timestamp: new Date('2024-01-12T18:30:00+08:00'),
    inputAudio: '/mock/input11.mp3',
    outputAudio: '/mock/output11.mp3',
    settings: { voice: 'Voice C', steps: 55, speed: 0.7, advanced: true }
  },
  {
    id: '12',
    timestamp: new Date('2024-01-12T16:45:00+08:00'),
    inputAudio: '/mock/input12.mp3',
    outputAudio: '/mock/output12.mp3',
    settings: { voice: 'Voice D', steps: 65, speed: 1.1, advanced: false }
  }
];
