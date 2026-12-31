import React, { useRef, useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface SpaceJourneyProps {
  onComplete: () => void;
  startLyrics: boolean;
  audioRef: React.RefObject<HTMLAudioElement | null>;
}

interface Word {
  text: string;
  time: number; // Exact onset time in seconds relative to background.mp3
}

interface Lyric {
  line: string;
  startTime: number;
  endTime: number;
  words: Word[];
}

// KONFIGURASI LIRIK - Sinkron langsung ke audioRef.current.currentTime
// Lagu: The Fray - Look After You (bagian reff mulai 1:44.2 pada lagu asli)
const lyrics: Lyric[] = [
  {
    line: "Oh-oh, oh-oh, be my baby",
    startTime: 0.0,
    endTime: 6.35,
    words: [
      { text: "Oh-oh,", time: 0.75 },
      { text: "oh-oh", time: 2.25 },
      { text: "Be", time: 3.95 },
      { text: "my", time: 4.35 },
      { text: "baby", time: 4.85 }
    ]
  },
  {
    line: "I'll look after you",
    startTime: 6.35,
    endTime: 11.9,
    words: [
      { text: "I'll", time: 6.75 },
      { text: "look", time: 7.25 },
      { text: "after", time: 7.95 },
      { text: "you", time: 8.95 }
    ]
  },
  {
    line: "And I'll look after you",
    startTime: 11.9,
    endTime: 19.0,
    words: [
      { text: "And", time: 12.35 },
      { text: "I'll", time: 12.95 },
      { text: "look", time: 13.50 },
      { text: "after", time: 14.25 },
      { text: "you", time: 15.40 }
    ]
  }
];

const MESSAGE_START_TIME = 19.0;
const PORTAL_START_TIME = 23.8;

export default function SpaceJourney({ onComplete, startLyrics, audioRef }: SpaceJourneyProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'lyrics' | 'message' | 'portal'>('lyrics');
  const [audioTime, setAudioTime] = useState(0);
  const phaseRef = useRef<'lyrics' | 'message' | 'portal'>('lyrics');
  const onCompleteRef = useRef(onComplete);
  const messageStartedRef = useRef(false);
  const portalStartedRef = useRef(false);
  const animationRef = useRef<number | undefined>(undefined);
  const zoomCompleteRef = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Continuous starfield & portal warp canvas animation (never resets on phase change)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars: { x: number; y: number; z: number; size: number; color: string; originalX: number; originalY: number }[] = [];
    let time = 0;
    let warpSpeed = 8;
    let portalProgress = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    for (let i = 0; i < 500; i++) {
      const originalX = (Math.random() - 0.5) * 2000;
      const originalY = (Math.random() - 0.5) * 2000;
      stars.push({
        x: originalX,
        y: originalY,
        z: Math.random() * 2000,
        size: Math.random() * 2.5 + 0.5,
        color: i % 3 === 0 ? '#ff80ab' : i % 3 === 1 ? '#ff4d6d' : '#ffb3c6',
        originalX,
        originalY
      });
    }

    const draw = () => {
      time += 0.016;
      const currentPhase = phaseRef.current;

      // Portal phase: zoom super cepat ~1.5 detik
      if (currentPhase === 'portal' && !zoomCompleteRef.current) {
        portalProgress += 0.011;
        warpSpeed = 8 + portalProgress * 200;

        if (portalProgress >= 1 && !zoomCompleteRef.current) {
          zoomCompleteRef.current = true;
          setTimeout(() => {
            onCompleteRef.current();
          }, 50);
        }
      }

      const trailAlpha = currentPhase === 'portal' ? Math.min(0.2, portalProgress * 0.4) : 0.05;
      ctx.fillStyle = `rgba(5, 5, 5, ${trailAlpha})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;

      stars.forEach(star => {
        star.z -= warpSpeed;

        if (star.z <= 0) {
          star.z = 2000;
          star.x = star.originalX;
          star.y = star.originalY;
        }

        let x = star.x;
        let y = star.y;

        if (currentPhase === 'portal') {
          const angle = Math.atan2(star.y, star.x) + time * (3 + portalProgress * 15);
          const distance = Math.sqrt(star.x * star.x + star.y * star.y);
          x = Math.cos(angle) * distance * (1 - portalProgress * 0.6);
          y = Math.sin(angle) * distance * (1 - portalProgress * 0.6);
        }

        const screenX = (x / star.z) * 450 + centerX;
        const screenY = (y / star.z) * 450 + centerY;
        const size = Math.max(0.1, (1 - star.z / 2000) * star.size * (currentPhase === 'portal' ? (1 + portalProgress * 4) : 1));

        if (currentPhase === 'portal' && size > 0.3 && portalProgress > 0.1) {
          const prevZ = star.z + warpSpeed;
          const prevX = (x / prevZ) * 450 + centerX;
          const prevY = (y / prevZ) * 450 + centerY;

          const gradient = ctx.createLinearGradient(prevX, prevY, screenX, screenY);
          gradient.addColorStop(0, `${star.color}00`);
          gradient.addColorStop(1, star.color);

          ctx.strokeStyle = gradient;
          ctx.lineWidth = size * 1.8;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(screenX, screenY);
          ctx.stroke();
        } else {
          ctx.fillStyle = star.color;
          ctx.beginPath();
          ctx.arc(screenX, screenY, size, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      animationRef.current = requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize);
    resize();
    draw();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  // Sync lyrics directly to <audio>.currentTime so words never drift from music
  useEffect(() => {
    if (!startLyrics) return;

    let rafId: number;
    let fallbackStart = performance.now();
    let audioHasProgressed = false;

    const tick = () => {
      const audio = audioRef.current;
      let t = 0;

      if (audio) {
        if (audio.currentTime > 0.01) {
          audioHasProgressed = true;
        }
        // Only fall back to wall clock if audio completely errored out
        if (audio.error && !audioHasProgressed) {
          t = (performance.now() - fallbackStart) / 1000;
        } else {
          t = audio.currentTime;
        }
      } else {
        t = (performance.now() - fallbackStart) / 1000;
      }

      setAudioTime(t);

      if (t >= MESSAGE_START_TIME && t < PORTAL_START_TIME && !messageStartedRef.current) {
        messageStartedRef.current = true;
        setPhase('message');
      }

      if (t >= PORTAL_START_TIME && !portalStartedRef.current) {
        portalStartedRef.current = true;
        setPhase('portal');
      }

      if (!portalStartedRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [startLyrics, audioRef]);

  const currentIndex = Math.max(
    0,
    lyrics.findIndex(l => audioTime >= l.startTime && audioTime < l.endTime)
  );
  const currentLyric = lyrics[currentIndex];
  const progressPercent = Math.min(100, Math.max(0, (audioTime / MESSAGE_START_TIME) * 100));

  return (
    <motion.div
      className="w-full h-full bg-[#050505]"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full"
        style={{ display: 'block' }}
      />

      <div className="fixed inset-0 flex flex-col items-center justify-center gap-8 pointer-events-none z-10">
        {startLyrics && phase === 'lyrics' ? (
          <div className="flex flex-col items-center justify-center gap-6">
            <motion.div
              key={`current-${currentIndex}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="text-3xl md:text-5xl font-mono text-center px-8 font-bold flex flex-wrap gap-3 md:gap-4 justify-center"
              style={{
                minHeight: '70px',
                maxWidth: '90vw'
              }}
            >
              {currentLyric.words.map((word, i) => {
                const isRevealed = audioTime >= word.time;
                const nextWord = currentLyric.words[i + 1];
                const isActive = isRevealed && (!nextWord || audioTime < nextWord.time);

                return (
                  <motion.span
                    key={`${currentIndex}-${i}`}
                    initial={{ opacity: 0, y: 20, scale: 0.8 }}
                    animate={
                      isRevealed
                        ? {
                            opacity: 1,
                            y: 0,
                            scale: isActive ? 1.07 : 1
                          }
                        : {
                            opacity: 0.12,
                            y: 8,
                            scale: 0.92
                          }
                    }
                    transition={{
                      duration: 0.32,
                      ease: 'easeOut'
                    }}
                    style={{
                      backgroundImage: 'linear-gradient(135deg, #ffffff 0%, #ff80ab 50%, #ff4d6d 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      filter: isActive
                        ? 'drop-shadow(0 0 32px rgba(255, 77, 109, 0.95))'
                        : isRevealed
                          ? 'drop-shadow(0 0 18px rgba(255, 77, 109, 0.55))'
                          : 'none',
                      display: 'inline-block'
                    }}
                  >
                    {word.text}
                  </motion.span>
                );
              })}
            </motion.div>

            {/* Subtle lyric progress bar */}
            <div className="w-48 h-1 rounded-full bg-white/10 overflow-hidden mt-2">
              <div
                className="h-full bg-gradient-to-r from-pink-400 to-rose-500 transition-[width] duration-150 ease-linear"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        ) : startLyrics && phase === 'message' ? (
          <motion.div
            key="surprise-message"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="relative flex flex-col items-center justify-center gap-4 px-8 text-center"
            style={{ maxWidth: '90vw' }}
          >
            <div className="absolute -inset-12 rounded-full bg-pink-500/15 blur-3xl pointer-events-none" />
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: [1, 1.15, 1] }}
              transition={{ duration: 1.4, repeat: Infinity, repeatType: 'loop' }}
              className="text-3xl md:text-4xl text-pink-400 drop-shadow-[0_0_20px_rgba(255,77,109,0.85)]"
            >
              ♥
            </motion.div>
            <div className="flex flex-col items-center gap-2">
              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.65, ease: 'easeOut' }}
                className="text-3xl md:text-5xl font-mono font-bold tracking-wide"
                style={{
                  backgroundImage: 'linear-gradient(135deg, #ffffff 0%, #ffb3c6 50%, #ff4d6d 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: 'drop-shadow(0 0 28px rgba(255, 77, 109, 0.85))'
                }}
              >
                I love you
              </motion.p>
              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.85, duration: 0.75, ease: 'easeOut' }}
                className="text-xl md:text-3xl font-mono font-medium tracking-wide"
                style={{
                  backgroundImage: 'linear-gradient(135deg, #ffffff 0%, #ffd6e0 55%, #ff80ab 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: 'drop-shadow(0 0 20px rgba(255, 128, 171, 0.7))'
                }}
              >
                and I hope we can meet soon
              </motion.p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="text-center"
          >
            <p className="text-white/50 font-mono text-base tracking-widest animate-pulse">
              ♾️ WARPING TO DESTINATION ♾️
            </p>
          </motion.div>
        )}
      </div>

      <button
        onClick={onComplete}
        className="fixed bottom-8 right-8 text-white/30 hover:text-white/60 transition-colors text-xs font-mono tracking-widest uppercase pointer-events-auto z-20 cursor-pointer"
      >
        Skip →
      </button>
    </motion.div>
  );
}
