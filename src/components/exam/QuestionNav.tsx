'use client'

interface QuestionNavProps {
  questions: { id: string; type: string }[]
  answers: Record<string, string | null>
  currentIndex: number
  onNavigate: (index: number) => void
}

export const QuestionNav = ({
  questions,
  answers,
  currentIndex,
  onNavigate,
}: QuestionNavProps) => {
  const answeredCount = Object.values(answers).filter((a) => a !== null && a !== '').length

  return (
    <div className="bg-white rounded-xl shadow-md p-4 sticky top-8">
      <div className="mb-4">
        <h3 className="font-semibold text-slate-800 mb-2">答题卡</h3>
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 bg-green-500 rounded-full"></span>
            已答 {answeredCount}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 bg-slate-200 rounded-full"></span>
            未答 {questions.length - answeredCount}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {questions.map((question, index) => {
          const isAnswered = answers[question.id] !== null && answers[question.id] !== ''
          const isCurrent = index === currentIndex

          return (
            <button
              key={question.id}
              onClick={() => onNavigate(index)}
              className={`w-10 h-10 rounded-lg font-medium text-sm transition-all ${
                isCurrent
                  ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                  : isAnswered
                  ? 'bg-green-500 text-white hover:bg-green-600'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {index + 1}
            </button>
          )
        })}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-200">
        <div className="text-sm text-slate-500 mb-2">题型分布</div>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-blue-500 rounded"></span>
            单选 {questions.filter((q) => q.type === 'SINGLE_CHOICE').length}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-green-500 rounded"></span>
            判断 {questions.filter((q) => q.type === 'TRUE_FALSE').length}
          </span>
        </div>
      </div>
    </div>
  )
}
