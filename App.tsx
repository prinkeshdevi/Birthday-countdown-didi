/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, MotionValue } from 'motion/react';
import { Star, Gift, Sparkles, PartyPopper, Heart } from 'lucide-react';

// Target date: June 7th of the current year (or next year if it already passed)
const getTargetDate = () => {
  const now = new Date();
  let target = new Date(now.getFullYear(), 5, 7); // Month is 0-indexed, so 5 is June
  if (now > target) {
    target = new Date(now.getFullYear() + 1, 5, 7);
  }
  return target;
};

const TARGET_DATE = getTargetDate();

const FIREWORK_COLORS = ['#fbbf24', '#f472b6', '#a78bfa', '#38bdf8', '#f87171', '#34d399', '#fb923c'];

interface UnitVisibility {
  days: boolean;
  hours: boolean;
  minutes: boolean;
  seconds: boolean;
}

export default function App() {
  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());
  const [isMounted, setIsMounted] = useState(false);
  const [bursts, setBursts] = useState<{id: number, x: number, y: number}[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [showSurprise, setShowSurprise] = useState(false);
  const [isLetterOpen, setIsLetterOpen] = useState(false);
  const [birthdayName, setBirthdayName] = useState("Didi");
  const [visibleUnits, setVisibleUnits] = useState<UnitVisibility>({
    days: true,
    hours: true,
    minutes: true,
    seconds: true,
  });

  // Mouse Tracking for Interactive Background & Tilt
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  
  // Real pixel values for the cursor flare
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  const mainX = useSpring(mouseX, { stiffness: 150, damping: 20 });
  const mainY = useSpring(mouseY, { stiffness: 150, damping: 20 });

  const rotateX = useTransform(mainY, [-1, 1], [10, -10]);
  const rotateY = useTransform(mainX, [-1, 1], [-10, 10]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const { clientX, clientY } = e;
    const { innerWidth, innerHeight } = window;
    
    // Normalize to -1 to 1 for tilt
    mouseX.set((clientX / innerWidth) * 2 - 1);
    mouseY.set((clientY / innerHeight) * 2 - 1);
    
    // Pixel values for flare
    cursorX.set(clientX);
    cursorY.set(clientY);
  }, [mouseX, mouseY, cursorX, cursorY]);

  const triggerBurst = useCallback((x: number, y: number) => {
    const newBurst = { id: Date.now() + Math.random(), x, y };
    setBursts(prev => [...prev, newBurst]);
    setTimeout(() => {
      setBursts(prev => prev.filter(b => b.id !== newBurst.id));
    }, 1500);
  }, []);

  useEffect(() => {
    setIsMounted(true);
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    // Initial celebration fireworks
    const timeoutIds: ReturnType<typeof setTimeout>[] = [];
    const fireworkCount = 6;
    for (let i = 0; i < fireworkCount; i++) {
      const id = setTimeout(() => {
        if (typeof window !== 'undefined') {
          triggerBurst(
            window.innerWidth * (0.1 + Math.random() * 0.8),
            window.innerHeight * (0.1 + Math.random() * 0.5)
          );
        }
      }, i * 400 + Math.random() * 300);
      timeoutIds.push(id);
    }

    return () => {
      clearInterval(timer);
      timeoutIds.forEach(clearTimeout);
    };
  }, [triggerBurst]);

  function calculateTimeLeft() {
    const difference = +TARGET_DATE - +new Date();
    let timeLeft = {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };

    if (difference > 0) {
      timeLeft = {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    }
    return timeLeft;
  }

  const handleScreenClick = useCallback((e: React.MouseEvent) => {
    // If clicking on settings overlay or button, don't trigger firework
    if ((e.target as HTMLElement).closest('.settings-area')) return;
    triggerBurst(e.clientX, e.clientY);
  }, [triggerBurst]);

  const isBirthday = 
    timeLeft.days === 0 && 
    timeLeft.hours === 0 && 
    timeLeft.minutes === 0 && 
    timeLeft.seconds === 0 &&
    isMounted;

  const toggleUnit = (unit: keyof UnitVisibility) => {
    setVisibleUnits(prev => ({ ...prev, [unit]: !prev[unit] }));
  };

  if (!isMounted) return null;

  const activeUnitsCount = Object.values(visibleUnits).filter(Boolean).length;

  return (
    <div 
      className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 flex flex-col items-center justify-center overflow-hidden relative font-sans cursor-none selection:bg-indigo-500/30"
      onClick={handleScreenClick}
      onMouseMove={handleMouseMove}
    >
      <CursorFlare x={cursorX} y={cursorY} />
      <Spotlight mouseX={mouseX} mouseY={mouseY} />
      <FloatingElements mouseX={mouseX} mouseY={mouseY} />
      <ConfettiBackground />
      
      {bursts.map(b => (
        <React.Fragment key={b.id}>
          <ClickBurst x={b.x} y={b.y} />
          <FireworkBurst x={b.x} y={b.y} />
        </React.Fragment>
      ))}

      {/* Settings Button */}
      <div className="absolute top-6 right-6 z-50 settings-area">
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-indigo-100 hover:bg-white/20 transition-all shadow-lg"
        >
          <Gift className={`w-6 h-6 transition-transform ${showSettings ? 'rotate-45' : ''}`} />
        </button>
        
        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className="absolute top-16 right-0 w-64 bg-slate-900/90 backdrop-blur-2xl rounded-3xl border border-indigo-300/20 p-6 shadow-2xl"
            >
              <h3 className="text-indigo-100 font-bold text-xl mb-4 border-b border-indigo-100/10 pb-2">Customize Timer</h3>
              
              <div className="mb-6 space-y-2">
                <label className="text-xs font-bold text-indigo-300 uppercase tracking-widest">Birthday Person</label>
                <input 
                  type="text" 
                  value={birthdayName}
                  onChange={(e) => setBirthdayName(e.target.value)}
                  placeholder="Enter name..."
                  className="w-full bg-white/5 border border-indigo-400/20 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-indigo-400 transition-colors"
                />
              </div>

              <div className="space-y-3">
                {(['days', 'hours', 'minutes', 'seconds'] as const).map((unit) => (
                  <label key={unit} className="flex items-center justify-between cursor-pointer group" onClick={() => toggleUnit(unit)}>
                    <span className="text-indigo-200 capitalize group-hover:text-indigo-100 transition-colors">{unit}</span>
                    <div 
                      className={`w-12 h-6 rounded-full transition-colors relative ${visibleUnits[unit] ? 'bg-indigo-500' : 'bg-slate-800'}`}
                    >
                      <motion.div 
                        animate={{ x: visibleUnits[unit] ? 24 : 4 }}
                        className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm"
                      />
                    </div>
                  </label>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      <AnimatePresence mode="wait">
        {!showSurprise ? (
          <motion.main 
            key="countdown"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1, filter: "blur(20px)" }}
            transition={{ duration: 0.8, ease: "anticipate" }}
            style={{ perspective: 1000 }}
            className="relative z-10 w-full max-w-4xl px-4 flex justify-center"
          >
            <motion.div
              style={{ rotateX, rotateY }}
              className="flex flex-col items-center justify-center p-8 md:p-12 text-center bg-slate-900/40 backdrop-blur-xl rounded-[3rem] border border-indigo-300/20 shadow-[0_0_50px_rgba(79,70,229,0.15)] w-full"
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 1, type: "spring" }}
                className="mb-10"
              >
                <h1 className="text-5xl md:text-7xl lg:text-9xl font-black text-indigo-50 drop-shadow-[0_0_15px_rgba(199,210,254,0.4)] mb-6 tracking-tight">
                  {isBirthday ? `Happy Birthday ${birthdayName}! 🎉` : "Birthday Countdown"}
                </h1>
                <p className="text-xl md:text-2xl text-indigo-200/90 font-medium flex items-center justify-center gap-3">
                  <Sparkles className="w-6 h-6 text-indigo-300 animate-pulse" />
                  June 7th
                  <Sparkles className="w-6 h-6 text-indigo-300 animate-pulse" />
                </p>
              </motion.div>

              {!isBirthday ? (
                <div className={`grid gap-4 md:gap-6 w-full px-4 overflow-hidden mb-12
                  ${activeUnitsCount === 1 ? 'grid-cols-1 max-w-xs' : 
                    activeUnitsCount === 2 ? 'grid-cols-2 max-w-lg' : 
                    activeUnitsCount === 3 ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-4'}
                `}>
                  {visibleUnits.days && <TimeUnit value={timeLeft.days} label="Days" />}
                  {visibleUnits.hours && <TimeUnit value={timeLeft.hours} label="Hours" />}
                  {visibleUnits.minutes && <TimeUnit value={timeLeft.minutes} label="Minutes" />}
                  {visibleUnits.seconds && <TimeUnit value={timeLeft.seconds} label="Seconds" />}
                </div>
              ) : (
                <motion.div 
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", bounce: 0.5, duration: 1.5 }}
                  className="text-center py-12 mb-12"
                >
                  <p className="text-4xl md:text-6xl text-indigo-50 mb-12 font-bold drop-shadow-md">It's time to celebrate! 🎂</p>
                  <div className="flex gap-8 justify-center">
                    <PartyPopper className="w-20 h-20 text-indigo-400 animate-bounce drop-shadow-lg" />
                    <Gift className="w-20 h-20 text-indigo-300 animate-bounce delay-75 drop-shadow-lg" />
                    <Star className="w-20 h-20 text-indigo-400 animate-bounce delay-150 drop-shadow-lg" fill="currentColor" />
                  </div>
                </motion.div>
              )}

              <motion.button
                whileHover={{ scale: 1.05, boxShadow: "0 0 30px rgba(99, 102, 241, 0.4)" }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowSurprise(true)}
                className="group relative px-8 py-4 bg-indigo-600 rounded-2xl text-white font-bold text-xl flex items-center gap-3 overflow-hidden shadow-xl transition-all"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-400 to-violet-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                <Gift className="w-6 h-6 relative z-10 animate-bounce" />
                <span className="relative z-10">Open Surprise for {birthdayName}</span>
                <Sparkles className="w-5 h-5 relative z-10 text-indigo-200" />
              </motion.button>
              
              <p className="mt-8 text-indigo-300/40 text-xs tracking-widest uppercase pointer-events-none">
                Click anywhere for magic
              </p>
            </motion.div>
          </motion.main>
        ) : (
          <motion.div
            key="surprise"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center p-6 text-center overflow-hidden"
          >
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-3xl" />
            
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              onClick={() => {
                setShowSurprise(false);
                setIsLetterOpen(false);
              }}
              className="absolute top-10 left-10 z-[70] text-indigo-300 hover:text-white transition-colors flex items-center gap-2 group px-4 py-2 bg-white/5 rounded-xl hover:bg-white/10"
            >
              ← Back
            </motion.button>

            <motion.div className="relative z-10 w-full max-w-2xl px-4">
              <AnimatePresence mode="wait">
                {!isLetterOpen ? (
                  <motion.div
                    key="envelope-view"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.8, filter: "blur(10px)" }}
                    transition={{ duration: 0.6 }}
                    className="flex flex-col items-center"
                  >
                    <motion.div
                      initial={{ y: -50, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.3, duration: 0.8 }}
                      className="mb-12 text-center"
                    >
                      <Sparkles className="w-12 h-12 text-indigo-400 mx-auto mb-4 animate-spin-slow" />
                      <h2 className="text-4xl md:text-6xl font-black text-white leading-tight tracking-tight">
                        Birthday <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">Surprise</span>
                      </h2>
                    </motion.div>

                    <div className="relative w-full max-w-md aspect-[4/3] flex items-center justify-center">
                      <motion.div 
                        className="relative w-full h-full cursor-pointer group"
                        onClick={() => setIsLetterOpen(true)}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        {/* Back of envelope */}
                        <div className="absolute inset-0 bg-indigo-900 rounded-2xl shadow-2xl overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent" />
                        </div>

                        {/* Envelope Front Panels */}
                        <div className="absolute inset-0 pointer-events-none">
                          <div className="absolute inset-y-0 left-0 w-1/2 bg-indigo-800/80 [clip-path:polygon(0%_0%,100%_50%,0%_100%)]" />
                          <div className="absolute inset-y-0 right-0 w-1/2 bg-indigo-800/80 [clip-path:polygon(100%_0%,0%_50%,100%_100%)]" />
                          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-indigo-700 [clip-path:polygon(0%_100%,50%_0%,100%_100%)]" />
                          <div
                            className="absolute inset-x-0 top-0 h-1/2 bg-indigo-600 shadow-xl origin-top z-20"
                            style={{ clipPath: "polygon(0% 0%, 100% 0%, 50% 100%)" }}
                          />
                        </div>

                        <div className="absolute inset-0 flex flex-col items-center justify-center z-30 pointer-events-none">
                          <motion.div 
                            animate={{ y: [0, -10, 0] }}
                            transition={{ repeat: Infinity, duration: 2 }}
                            className="bg-indigo-500 p-4 rounded-full shadow-lg border-4 border-white/20"
                          >
                            <Gift className="w-8 h-8 text-white" />
                          </motion.div>
                          <p className="mt-4 text-white font-bold tracking-widest uppercase text-sm">Click to reveal</p>
                        </div>
                      </motion.div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="message-view"
                    initial={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full max-w-2xl"
                  >
                    {/* Floating Hearts in Background */}
                    <div className="absolute -inset-20 pointer-events-none">
                      {Array.from({ length: 15 }).map((_, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, y: 100, x: Math.random() * 400 - 200 }}
                          animate={{ 
                            opacity: [0, 0.5, 0], 
                            y: -400,
                            x: (Math.random() * 400 - 200) + (Math.random() * 100 - 50) 
                          }}
                          transition={{ 
                            duration: 4 + Math.random() * 4, 
                            repeat: Infinity, 
                            delay: Math.random() * 5 
                          }}
                          className="absolute left-1/2 top-1/2 text-rose-500/20"
                        >
                          <Heart size={20 + Math.random() * 30} fill="currentColor" />
                        </motion.div>
                      ))}
                    </div>

                    <div className="relative bg-slate-900/40 backdrop-blur-3xl border border-white/10 rounded-[3rem] p-8 md:p-14 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.5)] overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-rose-500/5 pointer-events-none" />
                      
                      <div className="relative z-10 max-h-[70vh] overflow-y-auto custom-scrollbar">
                        <motion.div
                          initial="hidden"
                          animate="visible"
                          variants={{
                            hidden: { opacity: 0 },
                            visible: {
                              opacity: 1,
                              transition: { staggerChildren: 0.3, delayChildren: 0.2 }
                            }
                          }}
                          className="space-y-8"
                        >
                          <motion.div
                            variants={{
                              hidden: { scale: 0, opacity: 0, rotate: -20 },
                              visible: { scale: 1, opacity: 1, rotate: 0 }
                            }}
                          >
                            <Heart className="text-rose-500 w-14 h-14 mx-auto fill-current mb-6 shadow-glow shadow-rose-500/50" />
                          </motion.div>
                          
                          <div className="space-y-8">
                            {[
                              `Heyyyyy ${birthdayName} 💗`,
                              "I am soooo sooo excited for your birthday,",
                              "I guess more than you kyukiiii",
                              "I havee done something special for youuuu!!!",
                              "You are the light of our family and my biggest inspiration.",
                              "Your kindness and strength make every day better.",
                              "May this year bring you all the massive success and joy you deserve.",
                              "Keep shining bright, just like you always do! ✨",
                              "Loveeeeee yaaaaaaaaa!!!❤️🩹🫂"
                            ].map((text, i) => (
                              <motion.p
                                key={i}
                                variants={{
                                  hidden: { opacity: 0, y: 20, filter: "blur(8px)" },
                                  visible: { opacity: 1, y: 0, filter: "blur(0px)" }
                                }}
                                className="text-2xl md:text-3xl lg:text-4xl text-indigo-50 font-medium italic leading-snug drop-shadow-md text-center"
                              >
                                {text}
                              </motion.p>
                            ))}
                          </div>

                          <motion.div
                            variants={{
                              hidden: { opacity: 0, y: 20 },
                              visible: { opacity: 1, y: 0 }
                            }}
                            className="pt-12 flex justify-center gap-8"
                          >
                            <motion.div whileHover={{ scale: 1.2, rotate: 10 }}>
                              <Gift className="w-12 h-12 text-indigo-400" />
                            </motion.div>
                            <motion.div whileHover={{ scale: 1.2, rotate: -10 }}>
                              <PartyPopper className="w-12 h-12 text-indigo-300" />
                            </motion.div>
                            <motion.div whileHover={{ scale: 1.2, rotate: 10 }}>
                              <Star className="w-12 h-12 text-indigo-400 fill-current" />
                            </motion.div>
                          </motion.div>
                        </motion.div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

function TimeUnit({ value, label }: { value: number; label: string }) {
  return (
    <motion.div 
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      whileHover={{ y: -5, scale: 1.05 }}
      className="flex flex-col items-center bg-slate-900/40 backdrop-blur-md rounded-3xl p-6 md:p-8 border border-indigo-300/20 shadow-xl transition-all duration-300 hover:shadow-indigo-500/20 hover:border-indigo-400/40"
    >
      <div className="h-24 md:h-32 flex items-center justify-center overflow-hidden">
        <AnimatePresence mode="popLayout">
          <motion.span
            key={value}
            initial={{ y: -40, opacity: 0, filter: "blur(8px)" }}
            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 40, opacity: 0, filter: "blur(8px)" }}
            transition={{ duration: 0.4, type: "spring", bounce: 0.3 }}
            className="text-6xl md:text-8xl font-black text-indigo-50 drop-shadow-[0_0_10px_rgba(199,210,254,0.3)] tabular-nums"
          >
            {value.toString().padStart(2, '0')}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="text-sm md:text-lg font-bold text-indigo-200/80 uppercase tracking-[0.2em] mt-4 font-mono">
        {label}
      </span>
    </motion.div>
  );
}

const ClickBurst: React.FC<{ x: number, y: number }> = ({ x, y }) => {
  return (
    <div className="absolute pointer-events-none z-50" style={{ left: x, top: y }}>
      {Array.from({ length: 8 }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{
            x: (Math.random() - 0.5) * 150,
            y: (Math.random() - 0.5) * 150 - 50,
            scale: Math.random() * 1.5 + 0.5,
            opacity: 0,
            rotate: Math.random() * 360
          }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="absolute text-indigo-400 drop-shadow-[0_0_8px_rgba(79,70,229,0.8)]"
        >
          <Star fill="currentColor" size={20} />
        </motion.div>
      ))}
    </div>
  );
}

const FireworkBurst: React.FC<{ x: number, y: number }> = ({ x, y }) => {
  return (
    <div className="absolute pointer-events-none z-50" style={{ left: x, top: y }}>
      {Array.from({ length: 30 }).map((_, i) => {
        const angle = (i * 360) / 30 + (Math.random() * 10 - 5);
        const distance = Math.random() * 150 + 50;
        const rad = (angle * Math.PI) / 180;
        const destX = Math.cos(rad) * distance;
        const destY = Math.sin(rad) * distance;
        const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];

        return (
          <motion.div
            key={i}
            initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
            animate={{
              x: destX,
              y: destY + 80, // gravity effect
              scale: 0,
              opacity: 0,
            }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            className="absolute rounded-full"
            style={{
              width: '6px',
              height: '6px',
              backgroundColor: color,
              boxShadow: `0 0 10px ${color}, 0 0 20px ${color}`,
            }}
          />
        );
      })}
    </div>
  );
}

function ConfettiBackground() {
  const pieces = Array.from({ length: 120 }).map((_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 20,
    duration: Math.random() * 8 + 6,
    color: FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
    size: Math.random() * 10 + 2,
    rotation: Math.random() * 360,
    type: Math.random() > 0.8 ? 'glitter' : Math.random() > 0.5 ? 'circle' : 'square',
    oscillation: Math.random() * 20 + 5
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          className="absolute"
          style={{
            width: p.size,
            height: p.type === 'circle' || p.type === 'glitter' ? p.size : p.size * 1.5,
            backgroundColor: p.type === 'glitter' ? '#fff' : p.color,
            left: `${p.x}vw`,
            borderRadius: p.type === 'square' ? '1px' : '50%',
            rotate: p.rotation,
            boxShadow: p.type === 'glitter' ? '0 0 10px #fff' : 'none'
          }}
          initial={{ y: -100, opacity: 1 }}
          animate={{
            y: "110vh",
            rotate: p.rotation + 1440,
            x: [`${p.x}vw`, `${p.x + p.oscillation}vw`, `${p.x - p.oscillation}vw`, `${p.x}vw`],
            opacity: p.type === 'glitter' ? [0.2, 1, 0.2] : 1
          }}
          transition={{
            y: { duration: p.duration, repeat: Infinity, delay: p.delay, ease: "linear" },
            rotate: { duration: p.duration, repeat: Infinity, delay: p.delay, ease: "linear" },
            x: { duration: p.duration * 0.4, repeat: Infinity, delay: p.delay, ease: "easeInOut" },
            opacity: p.type === 'glitter' ? { duration: 0.5, repeat: Infinity } : {}
          }}
        />
      ))}
    </div>
  );
}

function CursorFlare({ x, y }: { x: MotionValue<number>; y: MotionValue<number> }) {
  return (
    <motion.div
      className="fixed top-0 left-0 w-8 h-8 rounded-full border-2 border-indigo-400/50 pointer-events-none z-[100] mix-blend-screen shadow-[0_0_20px_rgba(129,140,248,0.5)]"
      style={{
        x: useSpring(useTransform(x, (v) => v - 16), { stiffness: 500, damping: 30 }),
        y: useSpring(useTransform(y, (v) => v - 16), { stiffness: 500, damping: 30 }),
      }}
    >
      <div className="absolute inset-0 bg-indigo-400/20 rounded-full animate-ping" />
      <div className="absolute inset-2 bg-indigo-200 rounded-full" />
    </motion.div>
  );
}

function Spotlight({ mouseX, mouseY }: { mouseX: MotionValue<number>; mouseY: MotionValue<number> }) {
  const glowX = useTransform(mouseX, [-1, 1], [0, 100]);
  const glowY = useTransform(mouseY, [-1, 1], [0, 100]);

  return (
    <motion.div
      className="absolute inset-0 pointer-events-none z-0"
      style={{
        background: useTransform(
          [glowX, glowY],
          ([x, y]) => `radial-gradient(circle at ${x}% ${y}%, rgba(79, 70, 229, 0.15) 0%, transparent 40%)`
        )
      }}
    />
  );
}

function FloatingElements({ mouseX, mouseY }: { mouseX: MotionValue<number>; mouseY: MotionValue<number> }) {
  const elements = Array.from({ length: 40 }).map((_, i) => ({
    id: i,
    initialX: Math.random() * 100,
    initialY: Math.random() * 100,
    size: Math.random() * 20 + 10,
    duration: Math.random() * 25 + 20,
    delay: Math.random() * 15,
    type: Math.random() > 0.6 ? 'popper' : Math.random() > 0.3 ? 'star' : 'sparkle',
    color: FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)],
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {elements.map((el) => {
        // Elements repel from the mouse
        const moveX = useTransform(mouseX, (v) => {
          const dx = (el.initialX / 100) * 2 - 1 - v;
          const dist = Math.abs(dx);
          return dx * (dist < 0.5 ? (0.5 - dist) * 100 : 0);
        });
        const moveY = useTransform(mouseY, (v) => {
          const dy = (el.initialY / 100) * 2 - 1 - v;
          const dist = Math.abs(dy);
          return dy * (dist < 0.5 ? (0.5 - dist) * 100 : 0);
        });

        return (
          <motion.div
            key={el.id}
            className="absolute text-white/10 pointer-events-auto cursor-pointer"
            style={{ x: moveX, y: moveY, color: el.color }}
            initial={{ 
              left: `${el.initialX}vw`, 
              top: "110vh",
              rotate: 0,
              scale: el.size / 24,
              opacity: 0.1
            }}
            animate={{ 
              top: "-20vh",
              rotate: 360,
              left: [`${el.initialX}vw`, `${el.initialX + 10}vw`, `${el.initialX - 10}vw`, `${el.initialX}vw`],
              opacity: [0.1, 0.4, 0.1]
            }}
            whileHover={{
              scale: (el.size / 24) * 2.5,
              opacity: 1,
              filter: "brightness(1.5) drop-shadow(0 0 15px currentColor)",
              transition: { duration: 0.3 }
            }}
            transition={{ 
              top: { duration: el.duration, repeat: Infinity, delay: el.delay, ease: "linear" },
              left: { duration: el.duration * 2, repeat: Infinity, delay: el.delay, ease: "easeInOut" },
              rotate: { duration: el.duration, repeat: Infinity, delay: el.delay, ease: "linear" },
              opacity: { duration: el.duration, repeat: Infinity, delay: el.delay, ease: "linear" }
            }}
          >
            {el.type === 'popper' && <PartyPopper size={el.size * 2} />}
            {el.type === 'star' && <Star size={el.size * 2} fill="currentColor" />}
            {el.type === 'sparkle' && <Sparkles size={el.size * 2} />}
          </motion.div>
        );
      })}
    </div>
  );
}
