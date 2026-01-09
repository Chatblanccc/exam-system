'use client'

interface TrueFalseProps {
  selectedAnswer: string | null
  onSelect: (answer: string) => void
  disabled?: boolean
}

export const TrueFalse = ({
  selectedAnswer,
  onSelect,
  disabled = false,
}: TrueFalseProps) => {
  const options = [
    { value: '√', label: '正确', icon: '✓', color: 'green' },
    { value: '×', label: '错误', icon: '✗', color: 'red' },
  ]

  return (
    <div className="flex gap-4">
      {options.map((option) => {
        const isSelected = selectedAnswer === option.value

        return (
          <button
            key={option.value}
            onClick={() => !disabled && onSelect(option.value)}
            disabled={disabled}
            className={`flex-1 py-6 rounded-xl border-2 transition-all ${
              isSelected
                ? option.color === 'green'
                  ? 'border-green-500 bg-green-50'
                  : 'border-red-500 bg-red-50'
                : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            } ${disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
          >
            <div className="flex flex-col items-center gap-2">
              <span
                className={`text-4xl ${
                  isSelected
                    ? option.color === 'green'
                      ? 'text-green-600'
                      : 'text-red-600'
                    : 'text-slate-400'
                }`}
              >
                {option.icon}
              </span>
              <span
                className={`font-medium ${
                  isSelected
                    ? option.color === 'green'
                      ? 'text-green-700'
                      : 'text-red-700'
                    : 'text-slate-600'
                }`}
              >
                {option.label}
              </span>
            </div>
          </button>
        )
      })}
    </div>
  )
}
