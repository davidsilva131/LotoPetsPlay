'use client';

import { useState, useEffect, useCallback } from 'react';
import { CountdownTimer } from '@/components/game';

export default function CountdownTimerTestPage() {
  const [timeRemaining, setTimeRemaining] = useState(35);
  const [status, setStatus] = useState<string>('betting');
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 0) {
          setIsRunning(false);
          setStatus('spinning');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning]);

  const reset = useCallback((startFrom: number, initialStatus: string) => {
    setIsRunning(false);
    setTimeRemaining(startFrom);
    setStatus(initialStatus);
  }, []);

  const start = useCallback(() => {
    setIsRunning(true);
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center gap-8 p-8">
      <h1 className="text-2xl text-white font-bold">CountdownTimer Test Harness</h1>

      <div data-testid="timer-container" className="p-8 rounded-xl bg-gray-800">
        <CountdownTimer timeRemaining={timeRemaining} status={status} />
      </div>

      <div className="text-white text-center space-y-2">
        <p data-testid="time-display">
          timeRemaining: <span className="font-mono font-bold">{timeRemaining}</span>
        </p>
        <p data-testid="status-display">
          status: <span className="font-mono font-bold">{status}</span>
        </p>
        <p data-testid="running-display">
          running: <span className="font-mono font-bold">{isRunning ? 'true' : 'false'}</span>
        </p>
      </div>

      <div className="flex gap-4 flex-wrap justify-center">
        <button
          data-testid="btn-start"
          onClick={start}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
        >
          Start
        </button>
        <button
          data-testid="btn-reset-35"
          onClick={() => reset(35, 'betting')}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Reset 35s
        </button>
        <button
          data-testid="btn-reset-32"
          onClick={() => reset(32, 'betting')}
          className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700"
        >
          Reset 32s
        </button>
        <button
          data-testid="btn-reset-31"
          onClick={() => reset(31, 'betting')}
          className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700"
        >
          Reset 31s
        </button>
        <button
          data-testid="btn-set-urgent"
          onClick={() => {
            setIsRunning(false);
            setTimeRemaining(30);
            setStatus('betting');
          }}
          className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
        >
          Set 30s (urgent)
        </button>
        <button
          data-testid="btn-set-spinning"
          onClick={() => {
            setIsRunning(false);
            setTimeRemaining(0);
            setStatus('spinning');
          }}
          className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
        >
          Set Spinning
        </button>
      </div>
    </div>
  );
}
