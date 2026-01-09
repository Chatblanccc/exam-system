'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardBody, Button, Input } from '@/components/ui'
import { FileUpload, ExamPreview } from '@/components/teacher'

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

export default function UploadExamPage() {
  const router = useRouter()
  const [step, setStep] = useState<'upload' | 'preview' | 'settings'>('upload')
  const [questions, setQuestions] = useState<ParsedQuestion[]>([])
  const [examSettings, setExamSettings] = useState({
    title: '',
    description: '',
    isTimed: false,
    timeLimitMinutes: 60,
    startTime: '',
    endTime: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleUploadSuccess = (parsedQuestions: ParsedQuestion[]) => {
    setQuestions(parsedQuestions)
    setStep('preview')
  }

  const handleScoreChange = (index: number, score: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, score } : q))
    )
  }

  const handleRemove = (index: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index))
  }

  const handleImageAdd = (index: number, imageBase64: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i === index) {
          const currentImages = q.images || []
          return { ...q, images: [...currentImages, imageBase64] }
        }
        return q
      })
    )
  }

  const handleImageRemove = (index: number, imageIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i === index && q.images) {
          const newImages = q.images.filter((_, imgI) => imgI !== imageIndex)
          return { ...q, images: newImages.length > 0 ? newImages : undefined }
        }
        return q
      })
    )
  }

  const handleSubmit = async () => {
    if (!examSettings.title.trim()) {
      setError('请输入考试标题')
      return
    }

    if (questions.length === 0) {
      setError('请至少添加一道题目')
      return
    }

    setError(null)
    setSubmitting(true)

    try {
      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...examSettings,
          questions,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || '创建失败')
      }

      router.push(`/teacher/exams/${data.data.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">创建新试卷</h1>
      </div>

      {/* 步骤指示器 */}
      <div className="flex items-center gap-4">
        {['上传文档', '预览题目', '考试设置'].map((label, index) => {
          const stepNames = ['upload', 'preview', 'settings'] as const
          const isActive = step === stepNames[index]
          const isPast =
            stepNames.indexOf(step) > index

          return (
            <div
              key={label}
              className={`flex items-center gap-2 ${
                isActive
                  ? 'text-blue-600'
                  : isPast
                  ? 'text-green-600'
                  : 'text-slate-400'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : isPast
                    ? 'bg-green-600 text-white'
                    : 'bg-slate-200 text-slate-500'
                }`}
              >
                {isPast ? '✓' : index + 1}
              </div>
              <span className="font-medium">{label}</span>
              {index < 2 && (
                <div
                  className={`w-12 h-0.5 ${
                    isPast ? 'bg-green-600' : 'bg-slate-200'
                  }`}
                />
              )}
            </div>
          )
        })}
      </div>

      {/* 步骤内容 */}
      {step === 'upload' && (
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">上传 Word 试卷</h2>
          </CardHeader>
          <CardBody>
            <FileUpload onUploadSuccess={handleUploadSuccess} />
          </CardBody>
        </Card>
      )}

      {step === 'preview' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">预览并编辑题目</h2>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setStep('upload')
                      setQuestions([])
                    }}
                  >
                    重新上传
                  </Button>
                  <Button onClick={() => setStep('settings')}>
                    下一步
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardBody>
              <ExamPreview
                questions={questions}
                onScoreChange={handleScoreChange}
                onRemove={handleRemove}
                onImageAdd={handleImageAdd}
                onImageRemove={handleImageRemove}
              />
            </CardBody>
          </Card>
        </div>
      )}

      {step === 'settings' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">考试设置</h2>
            </CardHeader>
            <CardBody className="space-y-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <Input
                label="考试标题"
                placeholder="请输入考试标题"
                value={examSettings.title}
                onChange={(e) =>
                  setExamSettings((prev) => ({
                    ...prev,
                    title: e.target.value,
                  }))
                }
              />

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  考试描述（可选）
                </label>
                <textarea
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="请输入考试描述..."
                  value={examSettings.description}
                  onChange={(e) =>
                    setExamSettings((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="isTimed"
                  checked={examSettings.isTimed}
                  onChange={(e) =>
                    setExamSettings((prev) => ({
                      ...prev,
                      isTimed: e.target.checked,
                    }))
                  }
                  className="w-5 h-5 text-blue-600 rounded"
                />
                <label htmlFor="isTimed" className="text-slate-700">
                  限时考试
                </label>
              </div>

              {examSettings.isTimed && (
                <div className="pl-8">
                  <Input
                    type="number"
                    label="考试时长（分钟）"
                    min={1}
                    max={480}
                    value={examSettings.timeLimitMinutes}
                    onChange={(e) =>
                      setExamSettings((prev) => ({
                        ...prev,
                        timeLimitMinutes: parseInt(e.target.value) || 60,
                      }))
                    }
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <Input
                  type="datetime-local"
                  label="开始时间（可选）"
                  value={examSettings.startTime}
                  onChange={(e) =>
                    setExamSettings((prev) => ({
                      ...prev,
                      startTime: e.target.value,
                    }))
                  }
                />
                <Input
                  type="datetime-local"
                  label="结束时间（可选）"
                  value={examSettings.endTime}
                  onChange={(e) =>
                    setExamSettings((prev) => ({
                      ...prev,
                      endTime: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="flex items-center justify-between pt-4 border-t">
                <Button variant="outline" onClick={() => setStep('preview')}>
                  上一步
                </Button>
                <Button onClick={handleSubmit} loading={submitting}>
                  创建试卷
                </Button>
              </div>
            </CardBody>
          </Card>

          {/* 题目摘要 */}
          <Card>
            <CardBody>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">总题数</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {questions.length}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">总分值</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {questions.reduce((sum, q) => sum + q.score, 0)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">单选题</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {questions.filter((q) => q.type === 'SINGLE_CHOICE').length}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">判断题</p>
                  <p className="text-2xl font-bold text-green-600">
                    {questions.filter((q) => q.type === 'TRUE_FALSE').length}
                  </p>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  )
}
