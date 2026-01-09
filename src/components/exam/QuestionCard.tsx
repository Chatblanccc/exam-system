'use client'

import { SingleChoice } from './SingleChoice'
import { TrueFalse } from './TrueFalse'
import { QuestionImage } from './QuestionImage'

interface Question {
  id: string
  type: string
  content: string
  contentHtml?: string | null
  images?: string[] | null
  options: string[] | null
  optionsHtml?: string[] | null
  orderNum: number
  score: number
}

interface QuestionCardProps {
  question: Question
  questionNumber: number
  totalQuestions: number
  selectedAnswer: string | null
  onAnswerChange: (answer: string) => void
  onPrev: () => void
  onNext: () => void
  disabled?: boolean
}

export const QuestionCard = ({
  question,
  questionNumber,
  totalQuestions,
  selectedAnswer,
  onAnswerChange,
  onPrev,
  onNext,
  disabled = false,
}: QuestionCardProps) => {
  // 判断是否有图片
  const hasImages = question.images && question.images.length > 0

  return (
    <div className="bg-white rounded-xl shadow-md">
      {/* 题目头部 */}
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium ${
              question.type === 'SINGLE_CHOICE'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-green-100 text-green-700'
            }`}
          >
            {question.type === 'SINGLE_CHOICE' ? '单选题' : '判断题'}
          </span>
          <span className="text-sm text-slate-500">
            第 {questionNumber} / {totalQuestions} 题
          </span>
          {hasImages && (
            <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded-full">
              含图片
            </span>
          )}
        </div>
        <span className="text-sm font-medium text-slate-600">
          {question.score} 分
        </span>
      </div>

      {/* 题目内容 */}
      <div className="px-6 py-6">
        <div className="text-lg text-slate-800 mb-6 leading-relaxed">
          <span className="font-medium text-blue-600 mr-2">{questionNumber}.</span>
          {question.contentHtml ? (
            <span dangerouslySetInnerHTML={{ __html: question.contentHtml }} />
          ) : (
            question.content
          )}
        </div>

        {/* 显示图片 */}
        {hasImages && (
          <div className="mb-6">
            <QuestionImage images={question.images as string[]} />
          </div>
        )}

        {/* 选项区域 */}
        {question.type === 'SINGLE_CHOICE' && question.options ? (
          <SingleChoice
            options={question.options as string[]}
            optionsHtml={question.optionsHtml as string[] | undefined}
            selectedAnswer={selectedAnswer}
            onSelect={onAnswerChange}
            disabled={disabled}
          />
        ) : (
          <TrueFalse
            selectedAnswer={selectedAnswer}
            onSelect={onAnswerChange}
            disabled={disabled}
          />
        )}
      </div>

      {/* 导航按钮 */}
      <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between">
        <button
          onClick={onPrev}
          disabled={questionNumber === 1}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
            questionNumber === 1
              ? 'text-slate-300 cursor-not-allowed'
              : 'text-slate-600 hover:bg-slate-100'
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
              d="M15 19l-7-7 7-7"
            />
          </svg>
          上一题
        </button>

        <button
          onClick={onNext}
          disabled={questionNumber === totalQuestions}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
            questionNumber === totalQuestions
              ? 'text-slate-300 cursor-not-allowed'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          下一题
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
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}
