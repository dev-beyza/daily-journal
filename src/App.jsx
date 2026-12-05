import { useState, useEffect, useRef } from 'react';

function App() {
  const todayObj = new Date();
  const y = todayObj.getFullYear();
  const currentMonthIndex = todayObj.getMonth();
  const d = todayObj.getDate(); 
  const mNum = String(currentMonthIndex + 1).padStart(2, '0');
  const dNum = String(d).padStart(2, '0');
  const todayKey = `${y}-${mNum}-${dNum}`; 

  const dayNameOfWeek = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(todayObj);
  const monthNameLong = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(todayObj);
  const consistentDate = `${dayNameOfWeek}, ${d} ${monthNameLong}`;

  const hr = todayObj.getHours();
  let greeting = 'Good evening';
  if (hr < 12) greeting = 'Good morning';
  else if (hr < 18) greeting = 'Good afternoon';

  const [todos, setTodos] = useState(() => {
    const savedTodos = localStorage.getItem('todos');
    const lastActiveDate = localStorage.getItem('last_active_date');
    if (savedTodos) {
      const parsedTodos = JSON.parse(savedTodos);
      if (lastActiveDate !== todayKey) {
        return parsedTodos.map(todo => ({ ...todo, completed: false }));
      }
      return parsedTodos;
    }
    return [];
  });

  const [history, setHistory] = useState(() => JSON.parse(localStorage.getItem('history')) || {});
  const [isDarkMode, setIsDarkMode] = useState(() => JSON.parse(localStorage.getItem('darkMode')) || false);
  
  const [currentView, setCurrentView] = useState('splash'); 
  const [inputValue, setInputValue] = useState('');
  
  const [dailyIntention, setDailyIntention] = useState(() => localStorage.getItem('dailyIntention') || '');
  const [isIntentionFocused, setIsIntentionFocused] = useState(false);
  const [bestRecord, setBestRecord] = useState(() => JSON.parse(localStorage.getItem('bestRecord')) || 0);

  const [mainTimerMode, setMainTimerMode] = useState('pomodoro');
  const [isTimerFullscreen, setIsTimerFullscreen] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);
  
  // Pomodoro state
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerMode, setTimerMode] = useState('focus');

  // Stopwatch & Countdown state
  const [stopwatchSubMode, setStopwatchSubMode] = useState('countup');
  const [stopwatchTime, setStopwatchTime] = useState(0);
  const [isStopwatchRunning, setIsStopwatchRunning] = useState(false);

  const [customMinutes, setCustomMinutes] = useState(15);
  const [customTimeLeft, setCustomTimeLeft] = useState(15 * 60);
  const [isCustomRunning, setIsCustomRunning] = useState(false);

  // Clock state
  const [currentTime, setCurrentTime] = useState(new Date());

  const [dragId, setDragId] = useState(null);
  const dragItem = useRef(null);
  const dragOverItem = useRef(null);
  const currentMonthRef = useRef(null);

  // Yatay ekran (Landscape) algılama
  useEffect(() => {
    const checkLandscape = () => {
      const landscape = window.innerWidth > window.innerHeight && window.innerHeight < 550;
      setIsLandscape(landscape);
    };
    checkLandscape();
    window.addEventListener('resize', checkLandscape);
    window.addEventListener('orientationchange', checkLandscape);
    return () => {
      window.removeEventListener('resize', checkLandscape);
      window.removeEventListener('orientationchange', checkLandscape);
    };
  }, []);

  // Timer ekranından çıkıldığında tam ekranı kapat
  useEffect(() => {
    if (currentView !== 'timer') {
      setIsTimerFullscreen(false);
    }
  }, [currentView]);

  useEffect(() => {
    const themeColor = isDarkMode ? '#000000' : '#F2F2F7';
    document.documentElement.style.backgroundColor = themeColor;
    document.body.style.backgroundColor = themeColor;

    let metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (!metaThemeColor) {
      metaThemeColor = document.createElement('meta');
      metaThemeColor.name = 'theme-color';
      document.head.appendChild(metaThemeColor);
    }
    metaThemeColor.setAttribute('content', themeColor);
  }, [isDarkMode]);

  useEffect(() => {
    if (currentView === 'calendar' && currentMonthRef.current) {
      const timer = setTimeout(() => {
        currentMonthRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [currentView]);

  useEffect(() => { 
    localStorage.setItem('todos', JSON.stringify(todos)); 
    localStorage.setItem('last_active_date', todayKey); 
  }, [todos, todayKey]);
  useEffect(() => { localStorage.setItem('history', JSON.stringify(history)); }, [history]);
  useEffect(() => { localStorage.setItem('darkMode', JSON.stringify(isDarkMode)); }, [isDarkMode]);
  useEffect(() => { localStorage.setItem('dailyIntention', dailyIntention); }, [dailyIntention]);
  useEffect(() => { localStorage.setItem('bestRecord', JSON.stringify(bestRecord)); }, [bestRecord]);

  const completedCount = todos.filter((t) => t.completed).length;
  const progressPercentage = todos.length > 0 ? Math.round((completedCount / todos.length) * 100) : 0;
  const isCompleted = progressPercentage === 100;

  useEffect(() => {
    if (todos.length > 0) {
      setHistory(prev => ({ ...prev, [todayKey]: progressPercentage }));
    } else {
      setHistory(prev => { const newHist = { ...prev }; delete newHist[todayKey]; return newHist; });
    }
  }, [progressPercentage, todos.length, todayKey]);

  const getStreak = () => {
    let count = 0;
    let curr = new Date(todayObj);
    const getVal = (key) => history[key] === true ? 100 : history[key];
    if (getVal(todayKey) !== 100) curr.setDate(curr.getDate() - 1); 
    while(true) {
      const cy = curr.getFullYear();
      const cm = String(curr.getMonth() + 1).padStart(2, '0');
      const cd = String(curr.getDate()).padStart(2, '0');
      const k = `${cy}-${cm}-${cd}`;
      if (getVal(k) === 100) { count++; curr.setDate(curr.getDate() - 1); } 
      else break;
    }
    return count;
  };
  
  const streakCount = getStreak();
  const activeDay = isCompleted ? streakCount : streakCount + 1;

  useEffect(() => {
    if (streakCount > bestRecord) {
      setBestRecord(streakCount);
    }
  }, [streakCount, bestRecord]);

  // Pomodoro interval
  useEffect(() => {
    let interval = null;
    if (isTimerRunning && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0 && isTimerRunning) {
      setIsTimerRunning(false);
      if (navigator.vibrate) navigator.vibrate([500, 200, 500]);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timeLeft]);

  // Stopwatch (Count Up) interval
  useEffect(() => {
    let interval = null;
    if (isStopwatchRunning) {
      interval = setInterval(() => setStopwatchTime(prev => prev + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isStopwatchRunning]);

  // Countdown interval
  useEffect(() => {
    let interval = null;
    if (isCustomRunning && customTimeLeft > 0) {
      interval = setInterval(() => setCustomTimeLeft(prev => prev - 1), 1000);
    } else if (customTimeLeft === 0 && isCustomRunning) {
      setIsCustomRunning(false);
      if (navigator.vibrate) navigator.vibrate([500, 200, 500]);
    }
    return () => clearInterval(interval);
  }, [isCustomRunning, customTimeLeft]);

  // Clock interval
  useEffect(() => {
    let interval = null;
    if (currentView === 'timer' && mainTimerMode === 'clock') {
      interval = setInterval(() => setCurrentTime(new Date()), 1000);
    }
    return () => clearInterval(interval);
  }, [currentView, mainTimerMode]);

  const toggleTimer = () => setIsTimerRunning(!isTimerRunning);
  const resetTimer = () => {
    setIsTimerRunning(false);
    setTimeLeft(timerMode === 'focus' ? 25 * 60 : 5 * 60);
  };
  const switchTimerMode = (mode) => {
    setTimerMode(mode);
    setIsTimerRunning(false);
    setTimeLeft(mode === 'focus' ? 25 * 60 : 5 * 60);
  };

  const toggleStopwatch = () => setIsStopwatchRunning(!isStopwatchRunning);
  const resetStopwatch = () => {
    setIsStopwatchRunning(false);
    setStopwatchTime(0);
  };

  const toggleCustomTimer = () => {
    if (customTimeLeft === 0) {
      setCustomTimeLeft(customMinutes * 60);
    }
    setIsCustomRunning(!isCustomRunning);
  };
  const resetCustomTimer = () => {
    setIsCustomRunning(false);
    setCustomTimeLeft(customMinutes * 60);
  };
  const selectPresetMinutes = (mins) => {
    if (isCustomRunning) return;
    setCustomMinutes(mins);
    setCustomTimeLeft(mins * 60);
  };
  const adjustCustomMinutes = (delta) => {
    if (isCustomRunning) return;
    const nextMin = Math.min(180, Math.max(1, customMinutes + delta));
    setCustomMinutes(nextMin);
    setCustomTimeLeft(nextMin * 60);
  };
  
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const formatClockParts = (date) => {
    const timeString = new Intl.DateTimeFormat('en-US', { 
      hour: 'numeric', 
      minute: '2-digit', 
      hour12: true 
    }).format(date);
    const [time, period] = timeString.split(' ');
    return { time, period };
  };

  const getProgressBgColor = (percent) => {
    if (percent === 0 || percent === undefined) return isDarkMode ? 'bg-[#2C2C2E]' : 'bg-gray-200';
    if (percent < 35) return 'bg-rose-500 text-white'; 
    if (percent < 70) return 'bg-amber-500 text-white'; 
    if (percent < 100) return 'bg-lime-500 text-white'; 
    return 'bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]'; 
  };

  const getProgressTextColor = (percent) => {
    if (percent === 0 || percent === undefined) return isDarkMode ? 'text-[#2C2C2E]' : 'text-gray-200';
    if (percent < 35) return 'text-rose-500'; 
    if (percent < 70) return 'text-amber-500'; 
    if (percent < 100) return 'text-lime-500'; 
    return 'text-emerald-500'; 
  };

  const handleAddTodo = () => {
    if (inputValue.trim() === '') return;
    const newTodo = { id: Date.now(), text: inputValue, completed: false };
    setTodos([...todos, newTodo]);
    setInputValue('');
  };
  const toggleTodo = (id) => setTodos(todos.map((todo) => todo.id === id ? { ...todo, completed: !todo.completed } : todo));
  const deleteTodo = (id, e) => { e.stopPropagation(); setTodos(todos.filter((todo) => todo.id !== id)); };

  const dragStart = (e, position) => { dragItem.current = position; };
  const dragEnter = (e, position) => { dragOverItem.current = position; };
  const drop = () => {
    if (dragItem.current === null || dragOverItem.current === null || dragItem.current === dragOverItem.current) return;
    const copyListItems = [...todos];
    const dragItemContent = copyListItems[dragItem.current];
    copyListItems.splice(dragItem.current, 1);
    copyListItems.splice(dragOverItem.current, 0, dragItemContent);
    dragItem.current = null;
    dragOverItem.current = null;
    setTodos(copyListItems);
    setDragId(null);
  };

  const getCompactCalendar = () => {
    const data = [];
    for (let i = 0; i < 12; i++) {
      const tempDate = new Date(y, i, 1);
      const mName = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(tempDate);
      const daysInMonth = new Date(y, i + 1, 0).getDate();
      let startDay = tempDate.getDay();
      startDay = startDay === 0 ? 7 : startDay; 
      const days = [];
      for (let day = 1; day <= daysInMonth; day++) {
        const currentDay = new Date(y, i, day);
        const dayStr = `${y}-${String(i + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        days.push({ dayNum: day, dateStr: dayStr, isFuture: currentDay > todayObj && dayStr !== todayKey });
      }
      data.push({ monthName: mName, startDay, days });
    }
    return data;
  };
  const monthsData = getCompactCalendar();

  const radius = 35;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercentage / 100) * circumference;

  const bigRadius = 90;
  const bigCircumference = 2 * Math.PI * bigRadius;
  const bigStrokeDashoffset = bigCircumference - (progressPercentage / 100) * bigCircumference;

  const bgApp = isDarkMode ? 'bg-black text-white' : 'bg-[#F2F2F7] text-gray-900';
  const bgCard = isDarkMode ? 'bg-[#1C1C1E] border border-[#2C2C2E]' : 'bg-white border border-gray-100';
  const textMuted = isDarkMode ? 'text-gray-400' : 'text-gray-500';
  const inputBg = isDarkMode ? 'bg-[#2C2C2E] text-white placeholder-gray-500' : 'bg-[#F2F2F7] text-gray-900 placeholder-gray-400';
  const darkPurpleBtn = isDarkMode ? 'bg-[#7D53F9] hover:bg-[#8F68FA]' : 'bg-[#5E5CE6] hover:bg-[#4C49C3]'; 
  const checkColor = isDarkMode ? 'bg-[#7D53F9] border-[#7D53F9]' : 'bg-[#5E5CE6] border-[#5E5CE6]';

  const isAnyTimerRunning = isTimerRunning || isStopwatchRunning || isCustomRunning;
  const showFullscreenTimer = currentView === 'timer' && (isTimerFullscreen || isLandscape);

  // Tam ekran modundaki aktif zaman ve kontroller
  const getActiveFullscreenData = () => {
    if (mainTimerMode === 'pomodoro') {
      return {
        label: timerMode === 'focus' ? 'POMODORO • FOCUS' : 'POMODORO • BREAK',
        display: formatTime(timeLeft),
        isRunning: isTimerRunning,
        colorClass: isTimerRunning ? 'text-emerald-500' : (isDarkMode ? 'text-white' : 'text-gray-900'),
        onToggle: toggleTimer,
        onReset: resetTimer,
      };
    }
    if (mainTimerMode === 'stopwatch') {
      if (stopwatchSubMode === 'countup') {
        return {
          label: 'STOPWATCH • COUNT UP',
          display: formatTime(stopwatchTime),
          isRunning: isStopwatchRunning,
          colorClass: isStopwatchRunning ? 'text-amber-500' : (isDarkMode ? 'text-white' : 'text-gray-900'),
          onToggle: toggleStopwatch,
          onReset: resetStopwatch,
        };
      }
      return {
        label: 'STOPWATCH • COUNTDOWN',
        display: formatTime(customTimeLeft),
        isRunning: isCustomRunning,
        colorClass: isCustomRunning ? 'text-emerald-500' : (isDarkMode ? 'text-white' : 'text-gray-900'),
        onToggle: toggleCustomTimer,
        onReset: resetCustomTimer,
      };
    }
    const clockParts = formatClockParts(currentTime);
    return {
      label: consistentDate.toUpperCase(),
      display: clockParts.time,
      period: clockParts.period,
      isClock: true,
      colorClass: isDarkMode ? 'text-white' : 'text-gray-900',
    };
  };

  const Header = ({ onBack }) => (
    <div className="flex justify-between items-center w-full px-1 mb-6 sm:mb-8">
      <div className="flex items-center gap-2.5 min-w-0">
        {onBack && (
          <button 
            onClick={onBack} 
            aria-label="Back"
            className={`w-10 h-10 shrink-0 flex items-center justify-center rounded-full transition-all active:scale-90 ${isDarkMode ? 'bg-[#1C1C1E] text-gray-200 hover:text-white' : 'bg-white text-gray-700 shadow-sm hover:text-black'}`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.8} d="M15 19l-7-7 7-7" /></svg>
          </button>
        )}
        <span className={`text-[11px] sm:text-xs font-bold uppercase tracking-widest truncate ${textMuted}`}>{consistentDate}</span>
      </div>
      <button 
        onClick={() => setIsDarkMode(!isDarkMode)} 
        aria-label="Toggle theme"
        className={`w-10 h-10 shrink-0 flex items-center justify-center rounded-full transition-all active:scale-90 ${isDarkMode ? 'bg-[#1C1C1E] text-yellow-400' : 'bg-white text-[#5E5CE6] shadow-sm'}`}
      >
        {isDarkMode ? ( <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"/></svg> ) : ( <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"/></svg> )}
      </button>
    </div>
  );

  // TAM EKRAN / STANDBY TIMER GÖRÜNÜMÜ
  if (showFullscreenTimer) {
    const fs = getActiveFullscreenData();
    return (
      <div
        className={`fixed inset-0 z-50 ${bgApp} flex flex-col items-center justify-between transition-colors duration-500 select-none overflow-hidden`}
        style={{
          paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(1.5rem, env(safe-area-inset-left))',
          paddingRight: 'max(1.5rem, env(safe-area-inset-right))',
        }}
      >
        {/* Üst bilgi ve çıkış butonu */}
        <div className="w-full flex items-center justify-between">
          <span className={`text-[11px] sm:text-xs font-bold uppercase tracking-widest ${textMuted}`}>
            {fs.label}
          </span>
          {!isLandscape && (
            <button
              onClick={() => setIsTimerFullscreen(false)}
              aria-label="Exit fullscreen"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 ${isDarkMode ? 'bg-[#1C1C1E] text-gray-300 hover:text-white' : 'bg-white text-gray-700 shadow-sm hover:text-black'}`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Dev Saat / Sayaç */}
        <div className="flex-1 flex items-center justify-center w-full">
          <div className={`flex items-baseline justify-center font-black tracking-tighter tabular-nums leading-none transition-colors duration-500 ${fs.colorClass}`}>
            <span style={{ fontSize: 'min(23vw, 46vh)' }}>{fs.display}</span>
            {fs.period && (
              <span
                className="font-extrabold ml-3 text-gray-400"
                style={{ fontSize: 'min(7vw, 14vh)' }}
              >
                {fs.period}
              </span>
            )}
          </div>
        </div>

        {/* Alt Kontroller (Sadece sayaç modlarında) */}
        <div className="h-16 flex items-center justify-center gap-6">
          {!fs.isClock && (
            <>
              <button
                onClick={fs.onReset}
                aria-label="Reset"
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-all active:scale-90 opacity-75 hover:opacity-100 ${isDarkMode ? 'bg-[#1C1C1E] text-gray-300' : 'bg-white text-gray-600 shadow-sm'}`}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
              </button>
              <button
                onClick={fs.onToggle}
                aria-label={fs.isRunning ? 'Pause' : 'Start'}
                className={`w-16 h-16 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-lg ${fs.isRunning ? 'bg-amber-500 text-white shadow-amber-500/30' : 'bg-emerald-500 text-white shadow-emerald-500/30'}`}
              >
                {fs.isRunning ? (
                  <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                ) : (
                  <svg className="w-8 h-8 ml-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`min-h-[100dvh] w-full ${bgApp} px-4 sm:px-6 font-sans transition-colors duration-500 flex flex-col items-center overflow-x-hidden select-none`}
      style={{
        paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
        paddingBottom: 'max(2rem, env(safe-area-inset-bottom))',
      }}
    >
      <div className="w-full max-w-md flex flex-col flex-1">

        {currentView === 'splash' && (
          <div className="flex flex-col flex-1 animate-in fade-in duration-500">
            <Header />
            <div onClick={() => setCurrentView('home')} className="flex-1 flex flex-col items-center cursor-pointer w-full group">
              
              <div className="flex-[1]"></div>
              
              <div className="flex flex-col items-center justify-center transition-all duration-500">
                <h1 
                  className={`text-3xl sm:text-4xl uppercase tracking-tight mb-8 sm:mb-10 transition-transform group-hover:-translate-y-1 duration-500 ${isDarkMode ? 'text-white' : 'text-[#1C1C1E]'}`}
                  style={{ 
                    fontFamily: 'ui-rounded, "SF Pro Rounded", "Nunito", "Arial Rounded MT Bold", sans-serif',
                    fontWeight: 800
                  }}
                >
                  DAILY JOURNAL
                </h1>
                
                <div className={`relative flex items-center justify-center transition-all duration-500 transform group-hover:scale-105 active:scale-95 ${isCompleted ? 'drop-shadow-[0_0_25px_rgba(16,185,129,0.4)]' : ''}`}>
                  <svg className="w-[210px] h-[210px] sm:w-[240px] sm:h-[240px] transform -rotate-90" viewBox="0 0 200 200">
                    <circle cx="100" cy="100" r={bigRadius} stroke="currentColor" strokeWidth="12" fill="transparent" className={isDarkMode ? 'text-[#2C2C2E]' : 'text-gray-200'} />
                    <circle cx="100" cy="100" r={bigRadius} stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={bigCircumference} strokeDashoffset={bigStrokeDashoffset} strokeLinecap="round" className={`transition-all duration-1000 ease-out ${getProgressTextColor(progressPercentage)}`} />
                  </svg>
                  
                  <div className="absolute flex flex-col items-center">
                    <span className={`text-xs font-black uppercase tracking-widest mb-1 ${textMuted}`}>Day {activeDay}</span>
                    <span className={`text-5xl sm:text-6xl font-black tracking-tighter ${isCompleted ? (isDarkMode ? 'text-emerald-400' : 'text-emerald-500') : ''}`}>{progressPercentage}%</span>
                    <span className={`text-[10px] font-bold uppercase tracking-widest mt-1 transition-opacity ${isCompleted ? 'opacity-100 text-emerald-500' : 'opacity-0'}`}>Completed</span>
                  </div>
                </div>

                <span className={`mt-10 sm:mt-12 text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] opacity-60 group-hover:opacity-100 transition-opacity duration-300 ${textMuted}`}>
                  Tap to enter
                </span>
              </div>

              <div className="flex-[1.618]"></div>
              
            </div>
          </div>
        )}

        {currentView === 'home' && (
          <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300 w-full">
            <Header onBack={() => setCurrentView('splash')} />
            
            <div className="px-1 mb-4 sm:mb-6">
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight mb-3">{greeting}</h1>
              
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Set your focus for today..." 
                  value={dailyIntention} 
                  onChange={(e) => setDailyIntention(e.target.value)}
                  onFocus={() => setIsIntentionFocused(true)}
                  onBlur={() => setTimeout(() => setIsIntentionFocused(false), 150)}
                  className={`w-full text-base font-semibold outline-none bg-transparent transition-all border-b-2 border-transparent focus:border-gray-300 pb-2 pr-8 select-text ${isDarkMode ? 'text-gray-200 placeholder-gray-600 focus:border-gray-700' : 'text-gray-800 placeholder-gray-400'}`} 
                />
                {dailyIntention && isIntentionFocused && (
                  <button 
                    onMouseDown={(e) => { e.preventDefault(); setDailyIntention(''); }} 
                    className={`absolute right-0 top-0.5 p-1 rounded-full transition-colors ${isDarkMode ? 'text-gray-400 hover:text-gray-200' : 'text-gray-400 hover:text-gray-600'}`}
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3.5 sm:gap-5 pb-4">
              <div onClick={() => setCurrentView('calendar')} className={`cursor-pointer rounded-[2rem] sm:rounded-[2.5rem] p-5 sm:p-6 shadow-sm ${bgCard} hover:scale-[1.01] active:scale-[0.98] transition-all duration-200 flex items-center justify-between gap-4 min-h-[116px] sm:min-h-[128px]`}>
                <div className="flex flex-col justify-center min-w-0">
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-0.5">Chain</h2>
                  <p className={`text-sm font-bold mb-2 ${textMuted}`}>Day {activeDay}</p>
                  <div className={`inline-flex items-center self-start gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-black uppercase tracking-wider ${isDarkMode ? 'bg-[#2C2C2E] text-yellow-500' : 'bg-yellow-50 text-yellow-600 border border-yellow-100'}`}>
                    <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 2a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 2zM5.5 5.5A.75.75 0 016 6v3.25a4.25 4.25 0 008.5 0V6a.75.75 0 011.5 0v3.25a5.75 5.75 0 01-11.5 0V6a.75.75 0 01.5-.5z" clipRule="evenodd" /><path fillRule="evenodd" d="M10 13a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 13z" clipRule="evenodd" /><path d="M6 18h8v1.5H6V18z" /></svg>
                    Best: {bestRecord}
                  </div>
                </div>
                <div className="relative w-[72px] h-[72px] sm:w-[80px] sm:h-[80px] flex items-center justify-center shrink-0">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r={radius} stroke="currentColor" strokeWidth="10" fill="transparent" className={isDarkMode ? 'text-[#2C2C2E]' : 'text-gray-100'} />
                    <circle cx="50" cy="50" r={radius} stroke="currentColor" strokeWidth="10" fill="transparent" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" className={`transition-all duration-1000 ease-out ${getProgressTextColor(progressPercentage)} ${isCompleted ? 'drop-shadow-[0_0_8px_rgba(16,185,129,0.6)]' : ''}`} />
                  </svg>
                  <span className={`absolute text-base sm:text-lg font-black ${isCompleted ? (isDarkMode ? 'text-emerald-400' : 'text-emerald-500') : ''}`}>{progressPercentage}%</span>
                </div>
              </div>

              <div onClick={() => setCurrentView('tasks')} className={`cursor-pointer rounded-[2rem] sm:rounded-[2.5rem] p-5 sm:p-6 shadow-sm ${bgCard} hover:scale-[1.01] active:scale-[0.98] transition-all duration-200 flex items-center justify-between gap-4 min-h-[112px] sm:min-h-[124px]`}>
                <div className="flex flex-col justify-center min-w-0">
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-0.5">Tasks</h2>
                  <p className={`text-sm font-bold ${textMuted}`}>{completedCount} of {todos.length} done</p>
                </div>
                <div className={`w-[50px] h-[50px] sm:w-[56px] sm:h-[56px] rounded-full flex items-center justify-center shrink-0 transition-all ${isCompleted && todos.length > 0 ? getProgressBgColor(progressPercentage) : (isDarkMode ? 'bg-[#2C2C2E] text-white' : 'bg-gray-100 text-gray-800')}`}>
                   <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
                </div>
              </div>

              <div onClick={() => setCurrentView('timer')} className={`cursor-pointer rounded-[2rem] sm:rounded-[2.5rem] p-5 sm:p-6 shadow-sm ${bgCard} hover:scale-[1.01] active:scale-[0.98] transition-all duration-200 flex items-center justify-between gap-4 min-h-[112px] sm:min-h-[124px]`}>
                <div className="flex flex-col justify-center min-w-0">
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-0.5">Timer</h2>
                  <p className={`text-sm font-bold truncate ${isAnyTimerRunning ? 'text-emerald-500 animate-pulse' : textMuted}`}>
                    {isTimerRunning ? `Pomodoro: ${formatTime(timeLeft)}` : 
                     isStopwatchRunning ? `Stopwatch: ${formatTime(stopwatchTime)}` : 
                     isCustomRunning ? `Countdown: ${formatTime(customTimeLeft)}` :
                     'Pomodoro, Stopwatch, Clock'}
                  </p>
                </div>
                <div className={`w-[50px] h-[50px] sm:w-[56px] sm:h-[56px] rounded-full flex items-center justify-center shrink-0 transition-all ${isAnyTimerRunning ? 'bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]' : (isDarkMode ? 'bg-[#2C2C2E] text-white' : 'bg-gray-100 text-gray-800')}`}>
                   <svg className="w-5 h-5 sm:w-6 sm:h-6 ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>

            </div>
          </div>
        )}

        {currentView === 'tasks' && (
          <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300 w-full">
            <Header onBack={() => setCurrentView('home')} />
            
            <div className="mb-4 px-1">
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-3">Tasks</h2>
              <div className={`w-full h-3 rounded-full overflow-hidden ${isDarkMode ? 'bg-[#2C2C2E]' : 'bg-gray-200'}`}>
                <div className={`h-full rounded-full transition-all duration-700 ease-out ${getProgressBgColor(progressPercentage)}`} style={{ width: `${progressPercentage}%` }}></div>
              </div>
            </div>

            <div className={`rounded-[2rem] sm:rounded-[2.5rem] p-4 sm:p-6 shadow-sm ${bgCard} overflow-hidden`}>
              <div className="flex gap-2.5 sm:gap-3 mb-5">
                <input type="text" placeholder="Add a new task..." value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddTodo()} className={`flex-1 min-w-0 rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4 outline-none font-bold text-base transition-all select-text ${inputBg}`} />
                <button onClick={handleAddTodo} className={`text-white px-5 sm:px-6 py-3.5 sm:py-4 rounded-2xl font-black active:scale-95 transition-all shadow-sm shrink-0 ${darkPurpleBtn}`}>Add</button>
              </div>

              {todos.length === 0 ? (
                <div className={`text-center py-8 font-bold ${textMuted}`}>No tasks yet.</div>
              ) : (
                <ul className="flex flex-col">
                  {todos.map((todo, index) => (
                    <li key={todo.id} data-index={index} draggable={dragId === todo.id} onDragStart={(e) => dragStart(e, index)} onDragEnter={(e) => dragEnter(e, index)} onDragEnd={drop} onDragOver={(e) => e.preventDefault()} className={`flex items-center gap-2.5 sm:gap-4 py-3.5 sm:py-4 border-b last:border-none transition-colors ${isDarkMode ? 'border-[#2C2C2E]' : 'border-gray-100'}`}>
                      <div className="text-gray-400 cursor-grab active:cursor-grabbing px-1 shrink-0 touch-none" onMouseEnter={() => setDragId(todo.id)} onMouseLeave={() => setDragId(null)} onTouchStart={() => { dragItem.current = index; setDragId(todo.id); }} onTouchMove={(e) => { const touch = e.touches[0]; const target = document.elementFromPoint(touch.clientX, touch.clientY); if (target) { const li = target.closest('li[data-index]'); if (li) dragOverItem.current = Number(li.getAttribute('data-index')); } }} onTouchEnd={drop}>
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 8h16M4 16h16" /></svg>
                      </div>
                      <button type="button" onClick={() => toggleTodo(todo.id)} className="flex-1 min-w-0 flex items-center gap-3 text-left outline-none group">
                        <div className={`w-6 h-6 sm:w-7 sm:h-7 shrink-0 cursor-pointer rounded-full border-[3px] flex items-center justify-center transition-all duration-300 group-active:scale-90 ${todo.completed ? `${checkColor} scale-105` : isDarkMode ? 'border-gray-600' : 'border-gray-300'}`}>
                          {todo.completed && <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg>}
                        </div>
                        <span className={`text-base sm:text-lg font-bold flex-1 break-words transition-all duration-300 ${todo.completed ? 'text-gray-400 line-through opacity-50' : ''}`}>{todo.text}</span>
                      </button>
                      <button onClick={(e) => deleteTodo(todo.id, e)} className={`p-2 rounded-xl shrink-0 transition-all ${isDarkMode ? 'text-gray-500 hover:text-red-400' : 'text-gray-300 hover:text-red-500'}`}>
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {currentView === 'timer' && (
          <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300 w-full">
            <Header onBack={() => setCurrentView('home')} />
            
            <div className="mb-4 px-1 flex items-center justify-between">
              <div className="w-10"></div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Timer</h2>
              <button
                onClick={() => setIsTimerFullscreen(true)}
                aria-label="Fullscreen mode"
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 ${isDarkMode ? 'bg-[#1C1C1E] text-gray-300 hover:text-white' : 'bg-white text-gray-600 shadow-sm hover:text-black'}`}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 8V4h4m8 0h4v4m0 8v4h-4M8 20H4v-4" />
                </svg>
              </button>
            </div>

            <div className={`rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-10 shadow-sm ${bgCard} flex flex-col items-center justify-center`}>
              
              <div className={`flex w-full max-w-[320px] p-1.5 rounded-2xl mb-8 sm:mb-10 ${isDarkMode ? 'bg-[#2C2C2E]' : 'bg-gray-100'}`}>
                {['pomodoro', 'stopwatch', 'clock'].map(mode => (
                  <button 
                    key={mode}
                    onClick={() => setMainTimerMode(mode)} 
                    className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all capitalize ${mainTimerMode === mode ? (isDarkMode ? 'bg-[#1C1C1E] text-white shadow-sm' : 'bg-white text-gray-900 shadow-sm') : textMuted}`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {mainTimerMode === 'pomodoro' && (
                <>
                  <div className={`flex p-1 rounded-xl mb-6 sm:mb-8 ${isDarkMode ? 'bg-[#1C1C1E] border border-[#2C2C2E]' : 'bg-white border border-gray-200'}`}>
                    <button onClick={() => switchTimerMode('focus')} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${timerMode === 'focus' ? (isDarkMode ? 'bg-[#2C2C2E] text-white' : 'bg-gray-100 text-gray-900') : textMuted}`}>Focus</button>
                    <button onClick={() => switchTimerMode('break')} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${timerMode === 'break' ? (isDarkMode ? 'bg-[#2C2C2E] text-white' : 'bg-gray-100 text-gray-900') : textMuted}`}>Break</button>
                  </div>
                  <div className={`text-7xl sm:text-8xl font-black tracking-tighter mb-10 sm:mb-12 tabular-nums transition-colors duration-500 ${isTimerRunning ? 'text-emerald-500' : (isDarkMode ? 'text-white' : 'text-gray-900')}`}>
                    {formatTime(timeLeft)}
                  </div>
                  <div className="flex items-center gap-6">
                    <button onClick={resetTimer} className={`w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-90 ${isDarkMode ? 'bg-[#2C2C2E] text-gray-400 hover:text-white' : 'bg-gray-100 text-gray-500 hover:text-gray-900'}`}>
                      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                    </button>
                    <button onClick={toggleTimer} className={`w-20 h-20 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-lg ${isTimerRunning ? 'bg-amber-500 text-white shadow-amber-500/40' : 'bg-emerald-500 text-white shadow-emerald-500/40'}`}>
                      {isTimerRunning ? ( <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg> ) : ( <svg className="w-9 h-9 ml-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg> )}
                    </button>
                  </div>
                </>
              )}

              {mainTimerMode === 'stopwatch' && (
                <>
                  <div className={`flex p-1 rounded-xl mb-6 sm:mb-8 ${isDarkMode ? 'bg-[#1C1C1E] border border-[#2C2C2E]' : 'bg-white border border-gray-200'}`}>
                    <button onClick={() => setStopwatchSubMode('countup')} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${stopwatchSubMode === 'countup' ? (isDarkMode ? 'bg-[#2C2C2E] text-white' : 'bg-gray-100 text-gray-900') : textMuted}`}>Count Up</button>
                    <button onClick={() => setStopwatchSubMode('countdown')} className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${stopwatchSubMode === 'countdown' ? (isDarkMode ? 'bg-[#2C2C2E] text-white' : 'bg-gray-100 text-gray-900') : textMuted}`}>Countdown</button>
                  </div>

                  {stopwatchSubMode === 'countup' ? (
                    <>
                      <div className={`text-7xl sm:text-8xl font-black tracking-tighter mb-10 sm:mb-12 tabular-nums transition-colors duration-500 ${isStopwatchRunning ? 'text-amber-500' : (isDarkMode ? 'text-white' : 'text-gray-900')}`}>
                        {formatTime(stopwatchTime)}
                      </div>
                      <div className="flex items-center gap-6">
                        <button onClick={resetStopwatch} className={`w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-90 ${isDarkMode ? 'bg-[#2C2C2E] text-gray-400 hover:text-white' : 'bg-gray-100 text-gray-500 hover:text-gray-900'}`}>
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                        </button>
                        <button onClick={toggleStopwatch} className={`w-20 h-20 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-lg ${isStopwatchRunning ? 'bg-amber-500 text-white shadow-amber-500/40' : 'bg-emerald-500 text-white shadow-emerald-500/40'}`}>
                          {isStopwatchRunning ? ( <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg> ) : ( <svg className="w-9 h-9 ml-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg> )}
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-center gap-4 sm:gap-6 mb-6">
                        <button
                          onClick={() => adjustCustomMinutes(-1)}
                          aria-label="Decrease 1 minute"
                          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-xl font-black transition-all active:scale-90 ${isCustomRunning ? 'opacity-0 pointer-events-none' : 'opacity-100'} ${isDarkMode ? 'bg-[#2C2C2E] text-gray-200 hover:bg-[#3A3A3C]' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                        >
                          −
                        </button>

                        <div className={`text-7xl sm:text-8xl font-black tracking-tighter tabular-nums transition-colors duration-500 ${isCustomRunning ? 'text-emerald-500' : (isDarkMode ? 'text-white' : 'text-gray-900')}`}>
                          {formatTime(customTimeLeft)}
                        </div>

                        <button
                          onClick={() => adjustCustomMinutes(1)}
                          aria-label="Increase 1 minute"
                          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-xl font-black transition-all active:scale-90 ${isCustomRunning ? 'opacity-0 pointer-events-none' : 'opacity-100'} ${isDarkMode ? 'bg-[#2C2C2E] text-gray-200 hover:bg-[#3A3A3C]' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                        >
                          +
                        </button>
                      </div>

                      <div className={`flex items-center justify-center gap-2 mb-8 transition-opacity duration-300 ${isCustomRunning ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                        {[5, 15, 30, 60].map((mins) => {
                          const isSelected = customMinutes === mins && customTimeLeft === mins * 60;
                          return (
                            <button
                              key={mins}
                              onClick={() => selectPresetMinutes(mins)}
                              className={`px-3.5 py-2 rounded-full text-xs font-black transition-all active:scale-90 ${
                                isSelected
                                  ? (isDarkMode ? 'bg-white text-black' : 'bg-gray-900 text-white')
                                  : (isDarkMode ? 'bg-[#2C2C2E] text-gray-300 hover:bg-[#3A3A3C]' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')
                              }`}
                            >
                              {mins}m
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-6">
                        <button onClick={resetCustomTimer} className={`w-14 h-14 rounded-full flex items-center justify-center transition-all active:scale-90 ${isDarkMode ? 'bg-[#2C2C2E] text-gray-400 hover:text-white' : 'bg-gray-100 text-gray-500 hover:text-gray-900'}`}>
                          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                        </button>
                        <button onClick={toggleCustomTimer} className={`w-20 h-20 rounded-full flex items-center justify-center transition-all active:scale-95 shadow-lg ${isCustomRunning ? 'bg-amber-500 text-white shadow-amber-500/40' : 'bg-emerald-500 text-white shadow-emerald-500/40'}`}>
                          {isCustomRunning ? ( <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg> ) : ( <svg className="w-9 h-9 ml-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg> )}
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}

              {mainTimerMode === 'clock' && (
                <div className="flex flex-col items-center justify-center mt-6 mb-10">
                  <div className={`flex items-baseline justify-center tracking-tighter tabular-nums ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    <span className="text-7xl sm:text-8xl font-black">{formatClockParts(currentTime).time}</span>
                    <span className="text-2xl sm:text-3xl font-extrabold ml-2.5 text-gray-400">{formatClockParts(currentTime).period}</span>
                  </div>
                  <p className={`mt-5 text-sm font-bold uppercase tracking-widest ${textMuted}`}>Local Time</p>
                </div>
              )}

            </div>
          </div>
        )}

        {currentView === 'calendar' && (
          <div className="w-full animate-in fade-in duration-300">
            <Header onBack={() => setCurrentView('home')} />
            
            <div className={`rounded-[2rem] sm:rounded-[2.5rem] p-5 sm:p-8 shadow-sm ${bgCard} w-full mt-2`}>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight mb-6 sm:mb-8">{y} Chain</h2>
              
              <div className="grid grid-cols-2 gap-x-4 sm:gap-x-6 gap-y-8 sm:gap-y-10">
                {monthsData.map((month, index) => {
                  const isCurrentMonth = index === currentMonthIndex;
                  return (
                    <div 
                      key={index} 
                      ref={isCurrentMonth ? currentMonthRef : null}
                      className="flex flex-col items-center"
                    >
                      <h3 className={`text-xs sm:text-sm font-bold uppercase mb-2.5 ${isCurrentMonth ? (isDarkMode ? 'text-white' : 'text-black') : textMuted}`}>
                        {month.monthName}
                      </h3>
                      <div className="grid grid-cols-7 gap-1">
                        {Array.from({ length: month.startDay - 1 }).map((_, i) => (<div key={`empty-${i}`} className="w-4 h-4 sm:w-5 sm:h-5"></div>))}
                        {month.days.map(day => {
                          const val = history[day.dateStr]; const percent = val === true ? 100 : val;
                          let bgColor = getProgressBgColor(percent);
                          if (day.isFuture) bgColor = isDarkMode ? 'bg-transparent text-gray-700' : 'bg-transparent text-gray-300';
                          else if (percent === undefined) bgColor = isDarkMode ? 'bg-[#2C2C2E] text-gray-400' : 'bg-gray-200 text-gray-500';
                          
                          return (
                            <div key={day.dateStr} className={`w-4 h-4 sm:w-5 sm:h-5 rounded-[4px] flex items-center justify-center text-[8px] sm:text-[9px] font-bold ${bgColor}`}>
                              {day.dayNum}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default App;