import { useState, useEffect } from 'react';

export default function GameTimer({ gameId, onTimeUp }) {
  const [timeLeft, setTimeLeft] = useState(60); // 60 seconds
  const [isActive, setIsActive] = useState(true);
  const [isTimeUp, setIsTimeUp] = useState(false);

  // Handle time up in separate effect to avoid calling onTimeUp in timer effect
  useEffect(() => {
    if (isTimeUp) {
      onTimeUp();
    }
  }, [isTimeUp, onTimeUp]);

  useEffect(() => {
    let intervalId;
    
    if (isActive && timeLeft > 0) {
      intervalId = setInterval(() => {
        setTimeLeft(prevTime => {
          const newTime = prevTime - 1;
          
          // Only state updates - no API calls in useEffect
          if (newTime <= 0) {
            setIsActive(false);
            setIsTimeUp(true); // Flag for parent component to handle
            return 0;
          }
          
          return newTime;
        });
      }, 1000);
    }
        
    // Cleanup to prevent memory leaks
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isActive]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimerClass = () => {
    if (timeLeft <= 10) return 'timer critical';
    if (timeLeft <= 30) return 'timer warning';
    return 'timer';
  };

  return (
    <div className={getTimerClass()}>
      <div className="timer-label">Time Remaining:</div>
      <div className="timer-value">{formatTime(timeLeft)}</div>
    </div>
  );
}
