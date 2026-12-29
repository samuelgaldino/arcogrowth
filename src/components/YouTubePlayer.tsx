import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react';

declare global {
  interface Window {
    onYouTubeIframeAPIReady?: () => void;
    YT?: any;
  }
}

interface YouTubePlayerProps {
  url: string;
  key?: React.Key;
  onComplete?: () => void;
}

const getYouTubeId = (url: string) => {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/|live\/)|youtu\.be\/)([^"&?\/\s]{11})/);
  return match && match[1] ? match[1] : null;
};

// Helper function to format time (e.g., 85 -> "01:25")
const formatTime = (seconds: number) => {
  if (isNaN(seconds)) return '00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

export function YouTubePlayer({ url, onComplete }: YouTubePlayerProps) {
  const videoId = getYouTubeId(url);
  const containerRef = useRef<HTMLDivElement>(null);
  const placeholderIdRef = useRef(`yt-player-${Math.random().toString(36).substring(2, 11)}`);
  const placeholderId = placeholderIdRef.current;
  const playerRef = useRef<any>(null);
  const hasTriggeredComplete = useRef(false);

  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(100);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [useFallbackEmbed, setUseFallbackEmbed] = useState(false);

  // Load YouTube Iframe API Script (with automatic fallback if blocked)
  useEffect(() => {
    setUseFallbackEmbed(false);
    if (window.YT && window.YT.Player) return;

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    const onError = () => setUseFallbackEmbed(true);

    if (existingScript) {
      existingScript.addEventListener('error', onError);
    } else {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.addEventListener('error', onError);
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag?.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      } else {
        document.head.appendChild(tag);
      }
    }

    const fallbackTimer = setTimeout(() => {
      if (!window.YT || !window.YT.Player) {
        setUseFallbackEmbed(true);
      }
    }, 4500);

    return () => {
      clearTimeout(fallbackTimer);
      const script = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      script?.removeEventListener('error', onError);
    };
  }, [videoId]);

  // Initialize YT Player when script is ready and video ID changes
  useEffect(() => {
    if (!videoId) return;
    hasTriggeredComplete.current = false;

    let destroyed = false;
    let progressInterval: NodeJS.Timeout;
    let pollInterval: NodeJS.Timeout;

    const createPlayer = () => {
      if (destroyed) return;
      
      // Cleanup previous player if exists
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch (e) {
          console.error(e);
        }
      }

      playerRef.current = new window.YT.Player(placeholderId, {
        videoId: videoId,
        playerVars: {
          controls: 0,
          autoplay: 0,
          rel: 0,
          modestbranding: 1,
          showinfo: 0,
          iv_load_policy: 3,
          disablekb: 1,
          fs: 0,
          origin: window.location.origin,
          playsinline: 1,
        },
        events: {
          onReady: (event: any) => {
            if (destroyed) return;
            setIsReady(true);
            setDuration(event.target.getDuration());
            event.target.setVolume(volume);
            if (isMuted) {
              event.target.mute();
            } else {
              event.target.unmute();
            }
          },
          onStateChange: (event: any) => {
            if (destroyed) return;
            const state = event.data;
            
            // Player States: -1 (unstarted), 0 (ended), 1 (playing), 2 (paused), 3 (buffering), 5 (video cued)
            if (state === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              // Start tracking progress
              clearInterval(progressInterval);
              progressInterval = setInterval(() => {
                if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
                  const current = playerRef.current.getCurrentTime();
                  const total = playerRef.current.getDuration() || duration;
                  setCurrentTime(current);
                  if (total > 0 && current > total * 0.9 && !hasTriggeredComplete.current) {
                    hasTriggeredComplete.current = true;
                    if (onComplete) onComplete();
                  }
                }
              }, 250);
            } else {
              setIsPlaying(false);
              clearInterval(progressInterval);
              if (state === window.YT.PlayerState.ENDED) {
                setCurrentTime(duration);
                if (!hasTriggeredComplete.current) {
                  hasTriggeredComplete.current = true;
                  if (onComplete) onComplete();
                }
              }
            }
          },
        },
      });
    };

    const checkAndInit = () => {
      if (window.YT && window.YT.Player) {
        createPlayer();
      } else {
        // Fallback polling loop in case event was already dispatched or is loading
        pollInterval = setInterval(() => {
          if (window.YT && window.YT.Player) {
            createPlayer();
            clearInterval(pollInterval);
          }
        }, 100);
      }
    };

    checkAndInit();

    return () => {
      destroyed = true;
      clearInterval(progressInterval);
      clearInterval(pollInterval);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch (e) {
          // ignore
        }
      }
    };
  }, [videoId]);

  // Controls Visibility Timer on hover
  useEffect(() => {
    if (!isPlaying) {
      setShowControls(true);
      return;
    }

    const timer = setTimeout(() => {
      setShowControls(false);
    }, 2500);

    return () => clearTimeout(timer);
  }, [isPlaying, showControls]);

  const handlePlayPause = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!playerRef.current || !isReady) return;
    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!playerRef.current || !isReady) return;
    const value = parseFloat(e.target.value);
    playerRef.current.seekTo(value, true);
    setCurrentTime(value);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!playerRef.current || !isReady) return;
    const value = parseInt(e.target.value, 10);
    setVolume(value);
    playerRef.current.setVolume(value);
    if (value === 0) {
      setIsMuted(true);
      playerRef.current.mute();
    } else {
      setIsMuted(false);
      playerRef.current.unmute();
    }
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!playerRef.current || !isReady) return;
    if (isMuted) {
      setIsMuted(false);
      playerRef.current.unmute();
      playerRef.current.setVolume(volume || 50);
    } else {
      setIsMuted(true);
      playerRef.current.mute();
    }
  };

  const handleFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      containerRef.current.requestFullscreen().catch(err => {
        console.error('Error attempting to enable fullscreen:', err);
      });
    }
  };

  if (!videoId) {
    return (
      <div className="absolute inset-0 flex items-center justify-center text-white/50 bg-black">
        Link de vídeo inválido.
      </div>
    );
  }

  if (useFallbackEmbed) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${videoId}?rel=0&playsinline=1&modestbranding=1`}
        title="Player de vídeo"
        className="absolute inset-0 w-full h-full"
        frameBorder="0"
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    );
  }

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full bg-black group select-none overflow-hidden"
      onMouseMove={() => setShowControls(true)}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      onClick={handlePlayPause}
    >
      {/* Target element pointing to the YouTube Iframe wrapper */}
      <div className="absolute inset-0 w-full h-full pointer-events-none scale-[1.01]">
        <div id={placeholderId} className="w-full h-full" />
      </div>

      {/* Transparent Click Interceptor & Custom Play State Screen */}
      <div className="absolute inset-0 cursor-pointer flex items-center justify-center">
        {!isPlaying && isReady && (
          <div className="p-3.5 sm:p-5 rounded-full bg-black/60 text-white backdrop-blur-sm pointer-events-none transition-transform hover:scale-110">
            <Play className="w-7 h-7 sm:w-9 sm:h-9 ml-0.5 sm:ml-1" fill="white" />
          </div>
        )}
      </div>

      {/* Custom Floating Controls Dashboard */}
      <div 
        onClick={(e) => e.stopPropagation()} // Prevent clicking controls from toggling play
        className={`absolute bottom-0 left-0 right-0 p-2.5 sm:p-4 pt-8 sm:pt-10 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col gap-2 sm:gap-3 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Progress Slider Bar */}
        <div className="flex items-center gap-3">
          <input 
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1.5 focus:outline-none accent-red-600 bg-white/20 rounded-lg appearance-none cursor-pointer hover:h-2 transition-all duration-150"
            style={{
              background: `linear-gradient(to right, #dc2626 0%, #dc2626 ${duration > 0 ? (currentTime / duration) * 100 : 0}%, rgba(255,255,255,0.2) ${duration > 0 ? (currentTime / duration) * 100 : 0}%, rgba(255,255,255,0.2) 100%)`
            }}
          />
        </div>

        {/* Playback Controls Panel */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            {/* Play/Pause Button */}
            <button 
              onClick={handlePlayPause}
              className="p-1.5 text-white hover:text-red-500 rounded-lg transition-colors focus:outline-none shrink-0"
            >
              {isPlaying ? <Pause size={18} className="sm:w-5 sm:h-5" fill="white" /> : <Play size={18} className="sm:w-5 sm:h-5" fill="white" />}
            </button>

            {/* Time Indicators */}
            <div className="text-xs sm:text-sm font-mono text-white/90 whitespace-nowrap">
              {formatTime(currentTime)} <span className="opacity-40">/</span> {formatTime(duration)}
            </div>

            {/* Volume Dashboard */}
            <div className="flex items-center gap-2 group/volume sm:ml-2">
              <button 
                onClick={handleToggleMute}
                className="p-1 text-white hover:text-red-500 rounded-lg transition-colors focus:outline-none"
              >
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input 
                type="range"
                min={0}
                max={100}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="hidden sm:block w-0 overflow-hidden group-hover/volume:w-20 focus:outline-none accent-white bg-white/20 h-1 rounded-lg appearance-none cursor-pointer transition-all duration-300"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Fullscreen Button */}
            <button 
              onClick={handleFullscreen}
              className="p-1.5 text-white hover:text-red-500 rounded-lg transition-colors focus:outline-none"
            >
              <Maximize size={18} className="sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
