import React, { useState, useEffect, useRef } from 'react';
import { Affirmation } from '../types';
import { Play, Pause, Repeat, Trash2, Volume2, AlertCircle } from 'lucide-react';

interface Props {
  data: Affirmation;
  onDelete: (id: string) => void;
}

// Utility to convert Base64 PCM (16-bit, 24kHz, Mono) to WAV Blob URL
const pcmToWavBlobUrl = (base64Pcm: string): string => {
  const binaryString = window.atob(base64Pcm);
  const len = binaryString.length;
  const buffer = new ArrayBuffer(len);
  const view = new DataView(buffer);
  for (let i = 0; i < len; i++) {
    view.setUint8(i, binaryString.charCodeAt(i));
  }

  // WAV Header Parameters for Gemini Flash TTS (24kHz, 16-bit, Mono)
  const numChannels = 1;
  const sampleRate = 24000;
  const bitsPerSample = 16;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = len;

  const headerBuffer = new ArrayBuffer(44);
  const headerView = new DataView(headerBuffer);

  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      headerView.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  // RIFF chunk
  writeString(0, 'RIFF');
  headerView.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');

  // fmt subchunk
  writeString(12, 'fmt ');
  headerView.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  headerView.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  headerView.setUint16(22, numChannels, true);
  headerView.setUint32(24, sampleRate, true);
  headerView.setUint32(28, byteRate, true);
  headerView.setUint16(32, blockAlign, true);
  headerView.setUint16(34, bitsPerSample, true);

  // data subchunk
  writeString(36, 'data');
  headerView.setUint32(40, dataSize, true);

  const blob = new Blob([headerView, view], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
};

export const AffirmationCard: React.FC<Props> = ({ data, onDelete }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  // Initialize Audio
  useEffect(() => {
    if (data.audioBase64) {
      try {
        // Create WAV URL from raw PCM
        const url = pcmToWavBlobUrl(data.audioBase64);
        audioUrlRef.current = url;
        
        const audio = new Audio(url);
        audioRef.current = audio;

        const updateProgress = () => {
          if (audio.duration) {
            setProgress((audio.currentTime / audio.duration) * 100);
          }
        };

        const handleEnded = () => {
          setIsPlaying(false);
          setProgress(0);
        };

        const handlePlay = () => setIsPlaying(true);
        const handlePause = () => setIsPlaying(false);
        const handleError = (e: Event) => {
          console.error("Audio error:", e);
          setError("播放失败");
          setIsPlaying(false);
        };

        audio.addEventListener('timeupdate', updateProgress);
        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('play', handlePlay);
        audio.addEventListener('pause', handlePause);
        audio.addEventListener('error', handleError);

        return () => {
          audio.pause();
          audio.removeEventListener('timeupdate', updateProgress);
          audio.removeEventListener('ended', handleEnded);
          audio.removeEventListener('play', handlePlay);
          audio.removeEventListener('pause', handlePause);
          audio.removeEventListener('error', handleError);
          URL.revokeObjectURL(url);
          audioRef.current = null;
        };
      } catch (err) {
        console.error("Failed to prepare audio:", err);
        setError("音频数据无效");
      }
    }
  }, [data.audioBase64]);

  // Handle Looping
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = isLooping;
    }
  }, [isLooping]);

  const togglePlay = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(e => {
        console.error("Playback failed", e);
        setError("播放失败");
      });
    }
  };

  const toggleLoop = () => {
    setIsLooping(!isLooping);
  };

  return (
    <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6 mb-4 shadow-lg transition-all hover:bg-white/10">
      <div className="flex justify-between items-start mb-4">
        <p className="text-lg font-medium text-white leading-relaxed break-words w-full pr-4">
          "{data.text}"
        </p>
        <button 
          onClick={() => onDelete(data.id)}
          className="text-white/40 hover:text-red-400 transition-colors p-1"
          aria-label="删除"
        >
          <Trash2 size={18} />
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-center gap-2 text-red-400 text-xs mb-3 bg-red-500/10 p-2 rounded">
          <AlertCircle size={14} />
          <span>{error}</span>
        </div>
      )}

      {/* Progress Bar */}
      <div className="w-full bg-white/10 rounded-full h-1.5 mb-4 overflow-hidden relative">
         {/* Clickable area for seeking could be added here */}
        <div 
          className="bg-accent h-full transition-all duration-100 ease-linear shadow-[0_0_10px_rgba(0,210,255,0.5)]"
          style={{ width: `${progress}%` }}
        ></div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-white/50">
          <Volume2 size={14} />
          <span>AI 专属原声</span>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={toggleLoop}
            className={`p-2 rounded-full transition-all ${
              isLooping 
                ? 'text-accent bg-accent/10 shadow-[0_0_15px_rgba(0,210,255,0.2)]' 
                : 'text-white/60 hover:text-white hover:bg-white/5'
            }`}
            title="循环播放"
          >
            <Repeat size={20} />
          </button>

          <button
            onClick={togglePlay}
            disabled={!!error}
            className={`w-12 h-12 flex items-center justify-center rounded-full text-white shadow-lg transition-all ${
                error 
                ? 'bg-gray-600 cursor-not-allowed opacity-50'
                : 'bg-gradient-to-br from-accent to-purple-500 hover:scale-105 active:scale-95'
            }`}
          >
            {isPlaying ? <Pause size={24} fill="white" /> : <Play size={24} fill="white" className="ml-1" />}
          </button>
        </div>
      </div>
    </div>
  );
};