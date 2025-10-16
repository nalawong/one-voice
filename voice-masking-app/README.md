# Voice Masking Web App

A minimalist, mobile-responsive web application for AI-powered voice masking built with Next.js and shadcn/ui.

## Features

### Audio Input
- Record audio using web browser microphone
- Upload audio files (.mp3, .wav)
- Audio player with playback controls
- Reset functionality

### Configuration
- Voice selection from dropdown (mock data from CSV)
- Reference audio recording and upload
- Advanced settings toggle
- Diffusion Steps slider (1-200, default 50)
- Speed slider (0.5x-2x, default 1x)
- Input fields for precise control
- Reset buttons for all settings

### Audio Output
- Progress bar during generation
- Audio player for generated output
- Download functionality
- Real-time generation simulation

### Generation History
- Table showing last 10 generations
- Date/Time in GMT+8 timezone
- Input and output audio players
- Settings used for each generation
- "Show more" link to full history page

## Technology Stack

- **Framework**: Next.js 15 with App Router
- **UI Components**: shadcn/ui
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Date Formatting**: date-fns
- **Audio**: Web Audio API (MediaRecorder)

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Main page with three-column layout
│   ├── history/
│   │   └── page.tsx          # History page
│   ├── layout.tsx            # Root layout
│   └── globals.css           # Global styles
├── components/
│   ├── ui/                   # shadcn/ui components
│   ├── audio-input.tsx       # Audio input column
│   ├── audio-configure.tsx   # Configuration column
│   ├── audio-output.tsx      # Audio output column
│   └── generation-history.tsx # History table component
└── lib/
    ├── utils.ts              # Utility functions
    ├── mock-data.ts          # Mock data for voices and history
    └── audio-utils.ts        # Audio recording and playback utilities
```

## Responsive Design

- **Desktop**: 3-column grid layout
- **Tablet**: Stacked or 2-column layout
- **Mobile**: Single column stack

## Mock Data

The application uses mock data for:
- Voice options (8 different voices with gender and accent)
- Generation history (12 sample entries)
- Audio generation simulation

## Testing Checklist

- [x] File upload for .mp3 and .wav files
- [x] Audio recording in browser
- [x] Audio playback controls
- [x] All sliders and input fields
- [x] Toggle and accordion functionality
- [x] Generate button and progress simulation
- [x] Responsive layout on different screen sizes
- [x] Navigation to history page
- [x] Reset buttons functionality
- [x] GMT+8 timezone in timestamps

## Browser Compatibility

- Modern browsers with Web Audio API support
- MediaRecorder API for audio recording
- File API for audio uploads

## Future Enhancements

- Real audio processing API integration
- User authentication and data persistence
- More voice options and customization
- Audio waveform visualization
- Batch processing capabilities