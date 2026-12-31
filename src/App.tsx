import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Pause, Play, Music } from 'lucide-react';
import SpaceJourney from './components/SpaceJourney';
import HeartScene from './components/HeartScene';

export default function App() {
  const [stage, setStage] = useState<'space' | 'reveal'>('space');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioStarted, setAudioStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const startAudio = useCallback(() => {
    if (audioRef.current && !audioStarted) {
      audioRef.current.volume = 0.6;
      audioRef.current.currentTime = 0;
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
          })
          .catch(() => {});
      }
      setAudioStarted(true);
    }
  }, [audioStarted]);

  const toggleAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, []);

  const handleSpaceComplete = useCallback(() => {
    setStage('reveal');
  }, []);

  useEffect(() => {
    if (audioStarted) return;

    const handleInteraction = () => {
      startAudio();
    };

    document.addEventListener('click', handleInteraction);
    document.addEventListener('keydown', handleInteraction);
    document.addEventListener('touchstart', handleInteraction);

    return () => {
      document.removeEventListener('click', handleInteraction);
      document.removeEventListener('keydown', handleInteraction);
      document.removeEventListener('touchstart', handleInteraction);
    };
  }, [audioStarted, startAudio]);

  return (
    <div className="fixed inset-0 w-screen h-screen bg-[#050505] overflow-hidden">
      <audio
        ref={audioRef}
        loop
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      >
        <source src="/music/background.mp3" type="audio/mpeg" />
      </audio>

      {!audioStarted && (
        <div
          className="fixed inset-0 z-10000 flex items-center justify-center bg-black/80 backdrop-blur-sm cursor-pointer"
          onClick={startAudio}
        >
          <div className="text-center space-y-4">
            <div className="text-6xl animate-pulse">🎵</div>
            <div className="text-white text-xl font-mono">Click anywhere to start</div>
            <div className="text-pink-300/70 text-xs font-mono tracking-widest uppercase">
              The Fray — Look After You
            </div>
          </div>
        </div>
      )}

      {audioStarted && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-[11px] font-mono text-white/70">
            <Music className={`w-3.5 h-3.5 text-pink-400 ${isPlaying ? 'animate-pulse' : ''}`} />
            <span>The Fray - Look After You</span>
          </div>
          <button
            onClick={toggleAudio}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            className="w-10 h-10 rounded-full bg-pink-500/80 hover:bg-pink-500 text-white flex items-center justify-center shadow-[0_0_20px_rgba(255,77,109,0.5)] transition-all cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
        </div>
      )}

      <AnimatePresence mode="wait">
        {stage === 'space' ? (
          <motion.div
            key="space"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-0 w-full h-full"
          >
            <SpaceJourney
              onComplete={handleSpaceComplete}
              startLyrics={audioStarted}
              audioRef={audioRef}
            />
          </motion.div>
        ) : (
          <motion.div
            key="reveal"
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="fixed inset-0 w-full h-full"
          >
            <HeartScene />

            {/* Subtle tech overlays */}
            <div className="absolute top-8 left-8 text-[10px] font-mono text-white/10 uppercase tracking-widest space-y-1 z-20">
              <div>ln: 420</div>
              <div>id: 0xDEADBEEF</div>
              <div>type: organic_emotion</div>
            </div>

            <div className="absolute bottom-8 right-8 text-[10px] font-mono text-white/10 uppercase tracking-widest z-20">
              heart_reveal // success
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
