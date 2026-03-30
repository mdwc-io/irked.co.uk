import React, { useState, useRef, useEffect } from 'react';
import { Button } from './ui/button';
import { Slider } from './ui/slider';
import { 
  Play, Pause, Volume2, VolumeX, Headphones, Loader2, 
  RotateCcw, FastForward
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';

const AudioPlayer = ({ postId, audioInfo }) => {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [selectedVoice, setSelectedVoice] = useState('nova');
  const [audioLoaded, setAudioLoaded] = useState(false);

  const API_BASE = process.env.REACT_APP_BACKEND_URL || '';

  const voices = [
    { id: 'nova', label: 'Nova', description: 'Energetic' },
    { id: 'alloy', label: 'Alloy', description: 'Neutral' },
    { id: 'echo', label: 'Echo', description: 'Calm' },
    { id: 'fable', label: 'Fable', description: 'Expressive' },
    { id: 'onyx', label: 'Onyx', description: 'Deep' },
    { id: 'shimmer', label: 'Shimmer', description: 'Bright' },
  ];

  const speeds = [0.75, 1, 1.25, 1.5, 1.75, 2];

  const getAudioUrl = () => {
    return `${API_BASE}/api/posts/${postId}/audio?voice=${selectedVoice}&speed=1`;
  };

  const loadAudio = () => {
    if (!audioRef.current) return;
    
    setIsLoading(true);
    setHasError(false);
    audioRef.current.src = getAudioUrl();
    audioRef.current.load();
  };

  const togglePlay = () => {
    if (!audioRef.current) return;

    if (!audioLoaded) {
      loadAudio();
      return;
    }

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
      setIsLoading(false);
      setAudioLoaded(true);
      audioRef.current.play();
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
    setAudioLoaded(false);
  };

  const handleSeek = (value) => {
    if (audioRef.current && audioLoaded) {
      audioRef.current.currentTime = value[0];
      setCurrentTime(value[0]);
    }
  };

  const handleVolumeChange = (value) => {
    const newVolume = value[0];
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    if (audioRef.current) {
      if (isMuted) {
        audioRef.current.volume = volume || 0.5;
        setIsMuted(false);
      } else {
        audioRef.current.volume = 0;
        setIsMuted(true);
      }
    }
  };

  const handleSpeedChange = (speed) => {
    setPlaybackSpeed(speed);
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  };

  const handleVoiceChange = (voice) => {
    setSelectedVoice(voice);
    setAudioLoaded(false);
    setCurrentTime(0);
    setDuration(0);
    if (isPlaying) {
      setIsPlaying(false);
    }
  };

  const restart = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
    }
  };

  const formatTime = (time) => {
    if (!time || isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.addEventListener('play', () => setIsPlaying(true));
      audio.addEventListener('pause', () => setIsPlaying(false));
      audio.addEventListener('timeupdate', handleTimeUpdate);
      audio.addEventListener('loadedmetadata', handleLoadedMetadata);
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);

      return () => {
        audio.removeEventListener('play', () => setIsPlaying(true));
        audio.removeEventListener('pause', () => setIsPlaying(false));
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
      };
    }
  }, []);

  if (!audioInfo?.available) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-xl p-4 shadow-lg" data-testid="audio-player">
      <audio ref={audioRef} preload="none" />
      
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
          <Headphones className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h4 className="text-white font-semibold font-sans text-sm">Listen to this rant</h4>
          <p className="text-gray-400 text-xs font-sans">
            {audioInfo.estimated_duration_display} • {audioInfo.word_count} words
          </p>
        </div>
      </div>

      {/* Error State */}
      {hasError && (
        <div className="bg-red-500/20 text-red-300 text-sm p-3 rounded-lg mb-4 font-sans">
          Failed to load audio. Please try again.
        </div>
      )}

      {/* Main Controls */}
      <div className="flex items-center gap-4">
        {/* Play/Pause Button */}
        <Button
          onClick={togglePlay}
          disabled={isLoading}
          className="w-12 h-12 rounded-full bg-amber-500 hover:bg-amber-400 text-gray-900 flex items-center justify-center"
          data-testid="audio-play-button"
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : isPlaying ? (
            <Pause className="w-5 h-5" />
          ) : (
            <Play className="w-5 h-5 ml-0.5" />
          )}
        </Button>

        {/* Progress */}
        <div className="flex-1">
          <Slider
            value={[currentTime]}
            max={duration || 100}
            step={0.1}
            onValueChange={handleSeek}
            disabled={!audioLoaded}
            className="cursor-pointer"
          />
          <div className="flex justify-between mt-1">
            <span className="text-xs text-gray-400 font-sans">{formatTime(currentTime)}</span>
            <span className="text-xs text-gray-400 font-sans">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Restart */}
        <Button
          onClick={restart}
          variant="ghost"
          size="sm"
          disabled={!audioLoaded}
          className="text-gray-400 hover:text-white hover:bg-white/10"
        >
          <RotateCcw className="w-4 h-4" />
        </Button>

        {/* Volume */}
        <div className="flex items-center gap-2">
          <Button
            onClick={toggleMute}
            variant="ghost"
            size="sm"
            className="text-gray-400 hover:text-white hover:bg-white/10"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </Button>
          <div className="w-20 hidden sm:block">
            <Slider
              value={[isMuted ? 0 : volume]}
              max={1}
              step={0.1}
              onValueChange={handleVolumeChange}
              className="cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Secondary Controls */}
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/10">
        {/* Voice Selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white hover:bg-white/10 font-sans text-xs">
              Voice: {voices.find(v => v.id === selectedVoice)?.label}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-gray-800 border-gray-700">
            {voices.map((voice) => (
              <DropdownMenuItem
                key={voice.id}
                onClick={() => handleVoiceChange(voice.id)}
                className={`font-sans text-sm cursor-pointer ${selectedVoice === voice.id ? 'bg-amber-500/20 text-amber-400' : 'text-gray-300 hover:bg-white/10'}`}
              >
                {voice.label} <span className="text-gray-500 ml-2">({voice.description})</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Speed Selector */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white hover:bg-white/10 font-sans text-xs">
              <FastForward className="w-3 h-3 mr-1" />
              {playbackSpeed}x
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-gray-800 border-gray-700">
            {speeds.map((speed) => (
              <DropdownMenuItem
                key={speed}
                onClick={() => handleSpeedChange(speed)}
                className={`font-sans text-sm cursor-pointer ${playbackSpeed === speed ? 'bg-amber-500/20 text-amber-400' : 'text-gray-300 hover:bg-white/10'}`}
              >
                {speed}x {speed === 1 && '(Normal)'}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

export default AudioPlayer;
