'use client'

import { useRef } from 'react'
import { Card, CardHeader, CardBody, Button } from '@/components/ui'

interface ParsedQuestion {
  type: 'SINGLE_CHOICE' | 'TRUE_FALSE'
  content: string
  contentHtml?: string
  images?: string[]
  options?: string[]
  optionsHtml?: string[]
  correctAnswer: string
  score: number
}

interface ExamPreviewProps {
  questions: ParsedQuestion[]
  onScoreChange: (index: number, score: number) => void
  onRemove: (index: number) => void
  onImageAdd: (index: number, imageBase64: string) => void
  onImageRemove: (index: number, imageIndex: number) => void
}

export const ExamPreview = ({
  questions,
  onScoreChange,
  onRemove,
  onImageAdd,
  onImageRemove,
}: ExamPreviewProps) => {
  const singleChoiceQuestions = questions.filter(
    (q) => q.type === 'SINGLE_CHOICE'
  )
  const trueFalseQuestions = questions.filter((q) => q.type === 'TRUE_FALSE')
  const totalScore = questions.reduce((sum, q) => sum + q.score, 0)
  const questionsWithImages = questions.filter((q) => q.images && q.images.length > 0)

  return (
    <div className="space-y-6">
      {/* 统计信息 */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-blue-50 rounded-lg p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{questions.length}</p>
          <p className="text-sm text-slate-600">总题数</p>
        </div>
        <div className="bg-green-50 rounded-lg p-4 text-center">
          <p className="text-2xl font-bold text-green-600">{totalScore}</p>
          <p className="text-sm text-slate-600">总分值</p>
        </div>
        <div className="bg-purple-50 rounded-lg p-4 text-center">
          <p className="text-2xl font-bold text-purple-600">
            {singleChoiceQuestions.length} / {trueFalseQuestions.length}
          </p>
          <p className="text-sm text-slate-600">单选 / 判断</p>
        </div>
        <div className="bg-amber-50 rounded-lg p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">
            {questionsWithImages.length}
          </p>
          <p className="text-sm text-slate-600">含图片题目</p>
        </div>
      </div>

      {/* 单选题列表 */}
      {singleChoiceQuestions.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 bg-blue-500 text-white rounded-lg flex items-center justify-center text-sm">
              单
            </span>
            单选题 ({singleChoiceQuestions.length} 题)
          </h3>
          <div className="space-y-4">
            {questions.map((question, index) => {
              if (question.type !== 'SINGLE_CHOICE') return null
              return (
                <QuestionCard
                  key={index}
                  index={index}
                  question={question}
                  onScoreChange={onScoreChange}
                  onRemove={onRemove}
                  onImageAdd={onImageAdd}
                  onImageRemove={onImageRemove}
                />
              )
            })}
          </div>
        </div>
      )}

      {/* 判断题列表 */}
      {trueFalseQuestions.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 bg-green-500 text-white rounded-lg flex items-center justify-center text-sm">
              判
            </span>
            判断题 ({trueFalseQuestions.length} 题)
          </h3>
          <div className="space-y-4">
            {questions.map((question, index) => {
              if (question.type !== 'TRUE_FALSE') return null
              return (
                <QuestionCard
                  key={index}
                  index={index}
                  question={question}
                  onScoreChange={onScoreChange}
                  onRemove={onRemove}
                  onImageAdd={onImageAdd}
                  onImageRemove={onImageRemove}
                />
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

interface QuestionCardProps {
  index: number
  question: ParsedQuestion
  onScoreChange: (index: number, score: number) => void
  onRemove: (index: number) => void
  onImageAdd: (index: number, imageBase64: string) => void
  onImageRemove: (index: number, imageIndex: number) => void
}

const QuestionCard = ({
  index,
  question,
  onScoreChange,
  onRemove,
  onImageAdd,
  onImageRemove,
}: QuestionCardProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const hasImages = question.images && question.images.length > 0

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件')
      return
    }

    // 验证文件大小（最大 5MB）
    if (file.size > 5 * 1024 * 1024) {
      alert('图片大小不能超过 5MB')
      return
    }

    // 转换为 base64
    const reader = new FileReader()
    reader.onload = (event) => {
      const base64 = event.target?.result as string
      onImageAdd(index, base64)
    }
    reader.readAsDataURL(file)

    // 清空 input，允许重复选择同一文件
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-slate-50 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-600">
              第 {index + 1} 题
            </span>
            {hasImages && (
              <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded-full">
                含 {question.images!.length} 张图片
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-600">分值:</span>
              <input
                type="number"
                min="1"
                max="100"
                value={question.score}
                onChange={(e) =>
                  onScoreChange(index, parseInt(e.target.value) || 1)
                }
                className="w-16 px-2 py-1 border border-slate-300 rounded text-center text-sm"
              />
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={() => onRemove(index)}
            >
              删除
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardBody>
        {/* 题目内容 */}
        <div className="text-slate-800 mb-4">
          {question.contentHtml ? (
            <div dangerouslySetInnerHTML={{ __html: question.contentHtml }} />
          ) : (
            <p>{question.content}</p>
          )}
        </div>

        {/* 显示图片 */}
        {hasImages && (
          <div className="mb-4">
            <div className="flex flex-wrap gap-3">
              {question.images!.map((img, imgIndex) => (
                <div key={imgIndex} className="relative group">
                  <img
                    src={img}
                    alt={`题目图片 ${imgIndex + 1}`}
                    className="max-h-40 rounded-lg border border-slate-200 shadow-sm"
                  />
                  {/* 删除图片按钮 */}
                  <button
                    onClick={() => onImageRemove(index, imgIndex)}
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full 
                               flex items-center justify-center text-sm opacity-0 group-hover:opacity-100 
                               transition-opacity shadow-md hover:bg-red-600"
                    title="删除图片"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 上传图片按钮 */}
        <div className="mb-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
            id={`image-upload-${index}`}
          />
          <label
            htmlFor={`image-upload-${index}`}
            className="inline-flex items-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 
                       text-slate-700 text-sm rounded-lg cursor-pointer transition-colors border border-dashed border-slate-300"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            添加图片
          </label>
          <span className="ml-2 text-xs text-slate-500">
            支持 JPG、PNG、GIF，最大 5MB
          </span>
        </div>

        {/* 选项 */}
        {question.type === 'SINGLE_CHOICE' && question.options && (
          <div className="space-y-2 mb-4">
            {question.options.map((option, optIndex) => {
              const htmlOption = question.optionsHtml?.[optIndex]
              const hasOptionImage = htmlOption?.includes('<img')
              
              return (
                <div
                  key={optIndex}
                  className={`px-4 py-2 rounded-lg ${
                    option.startsWith(question.correctAnswer)
                      ? 'bg-green-100 border border-green-300'
                      : 'bg-slate-50'
                  }`}
                >
                  {hasOptionImage && htmlOption ? (
                    <div 
                      dangerouslySetInnerHTML={{ __html: htmlOption }}
                      className="[&_img]:max-h-24 [&_img]:rounded [&_img]:my-1"
                    />
                  ) : (
                    option
                  )}
                </div>
              )
            })}
          </div>
        )}

        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-500">正确答案:</span>
          <span className="font-medium text-green-600">
            {question.correctAnswer}
          </span>
        </div>
      </CardBody>
    </Card>
  )
}
