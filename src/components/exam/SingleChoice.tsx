'use client'

interface SingleChoiceProps {
  options: string[]
  optionsHtml?: string[]
  selectedAnswer: string | null
  onSelect: (answer: string) => void
  disabled?: boolean
}

export const SingleChoice = ({
  options,
  optionsHtml,
  selectedAnswer,
  onSelect,
  disabled = false,
}: SingleChoiceProps) => {
  return (
    <div className="space-y-3">
      {options.map((option, index) => {
        const optionLetter = option.charAt(0)
        const isSelected = selectedAnswer === optionLetter
        const htmlContent = optionsHtml?.[index]
        
        // 检查选项是否包含图片
        const hasImage = htmlContent?.includes('<img')

        return (
          <button
            key={index}
            onClick={() => !disabled && onSelect(optionLetter)}
            disabled={disabled}
            className={`w-full text-left px-4 py-3 rounded-lg border-2 transition-all ${
              isSelected
                ? 'border-blue-500 bg-blue-50 text-blue-800'
                : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
            } ${disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0 ${
                  isSelected
                    ? 'bg-blue-500 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {optionLetter}
              </span>
              <div className="flex-1">
                {hasImage && htmlContent ? (
                  <div 
                    dangerouslySetInnerHTML={{ __html: htmlContent.substring(2).trim() }}
                    className="[&_img]:max-h-32 [&_img]:rounded [&_img]:my-2"
                  />
                ) : (
                  <span>{option.substring(2).trim()}</span>
                )}
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
