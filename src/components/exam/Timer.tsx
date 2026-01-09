'use client'

import { useState, useEffect } from 'react'

interface TimerProps {
  startTime: Date
  timeLimitMinutes: number
  onTimeUp: () => void
}

export const Timer = ({ startTime, timeLimitMinutes, onTimeUp }: TimerProps) => {
  const [timeLeft, setTimeLeft] = useState<number>(0)

  useEffect(() => {
    const calculateTimeLeft = () => {
      const start = new Date(startTime).getTime()
      const limit = timeLimitMinutes * 60 * 1000
      const elapsed = Date.now() - start
      const remaining = Math.max(0, limit - elapsed)
      return Math.floor(remaining / 1000)
    }

    setTimeLeft(calculateTimeLeft())

    const timer = setInterval(() => {
      const remaining = calculateTimeLeft()
      setTimeLeft(remaining)

      if (remaining <= 0) {
        clearInterval(timer)
        onTimeUp()
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [startTime, timeLimitMinutes, onTimeUp])

  const hours = Math.floor(timeLeft / 3600)
  const minutes = Math.floor((timeLeft % 3600) / 60)
  const seconds = timeLeft % 60

  const isLow = timeLeft < 300 // 小于5分钟警告

  return (
    <div
      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-lg ${
        isLow
          ? 'bg-red-100 text-red-700 animate-pulse'
          : 'bg-slate-100 text-slate-700'
      }`}
    >
      <svg
        className="w-5 h-5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      <span>
        {hours > 0 && `${hours.toString().padStart(2, '0')}:`}
        {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
      </span>
    </div>
  )
}
