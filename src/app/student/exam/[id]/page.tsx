'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button, Modal } from '@/components/ui'
import { Timer, QuestionNav, QuestionCard } from '@/components/exam'

interface Question {
  id: string
  type: string
  content: string
  options: string[] | null
  orderNum: number
  score: number
}

interface Submission {
  id: string
  startTime: string
  status: string
  answers: {
    questionId: string
    studentAnswer: string | null
  }[]
}

interface Exam {
  id: string
  title: string
  isTimed: boolean
  timeLimitMinutes: number | null
  totalScore: number
  questions: Question[]
  submission: Submission | null
}

export default function ExamPage() {
  const params = useParams()
  const router = useRouter()
  const [exam, setExam] = useState<Exam | null>(null)
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [answers, setAnswers] = useState<Record<string, string | null>>({})
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [showResultModal, setShowResultModal] = useState(false)
  const [result, setResult] = useState<{
    totalScore: number
    maxScore: number
    correctCount: number
    totalQuestions: number
  } | null>(null)

  useEffect(() => {
    if (params.id) {
      fetchExamAndStart()
    }
  }, [params.id])

  const fetchExamAndStart = async () => {
    try {
      // 获取考试详情
      const examRes = await fetch(`/api/exams/${params.id}`)
      const examData = await examRes.json()

      if (!examData.success) {
        alert(examData.error || '获取考试信息失败')
        router.push('/student/dashboard')
        return
      }

      setExam(examData.data)

      // 开始考试或获取已有提交
      const startRes = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId: params.id }),
      })

      const startData = await startRes.json()

      if (!startRes.ok) {
        alert(startData.error || '开始考试失败')
        router.push('/student/dashboard')
        return
      }

      setSubmission(startData.data)

      // 初始化答案状态
      const initialAnswers: Record<string, string | null> = {}
      startData.data.answers.forEach(
        (a: { questionId: string; studentAnswer: string | null }) => {
          initialAnswers[a.questionId] = a.studentAnswer
        }
      )
      setAnswers(initialAnswers)
    } catch (error) {
      console.error('加载考试失败:', error)
      alert('加载考试失败')
      router.push('/student/dashboard')
    } finally {
      setLoading(false)
    }
  }

  const saveAnswer = async (questionId: string, answer: string) => {
    if (!submission) return

    setAnswers((prev) => ({ ...prev, [questionId]: answer }))

    try {
      await fetch(`/api/submissions/${submission.id}/answer`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, answer }),
      })
    } catch (error) {
      console.error('保存答案失败:', error)
    }
  }

  const handleSubmit = async () => {
    if (!submission) return

    setSubmitting(true)
    setShowConfirmModal(false)

    try {
      const res = await fetch(`/api/submissions/${submission.id}/submit`, {
        method: 'POST',
      })

      const data = await res.json()

      if (data.success) {
        setResult(data.data)
        setShowResultModal(true)
      } else {
        alert(data.error || '提交失败')
      }
    } catch (error) {
      console.error('提交失败:', error)
      alert('提交失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleTimeUp = useCallback(() => {
    handleSubmit()
  }, [submission])

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">正在加载考试...</p>
        </div>
      </div>
    )
  }

  if (!exam || !submission) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-100">
        <p className="text-slate-600">考试加载失败</p>
      </div>
    )
  }

  const currentQuestion = exam.questions[currentIndex]
  const unansweredCount = Object.values(answers).filter(
    (a) => a === null || a === ''
  ).length

  return (
    <div className="min-h-screen bg-slate-100">
      {/* 顶部栏 */}
      <header className="fixed top-0 left-0 right-0 bg-white shadow-sm z-40">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{exam.title}</h1>
            <p className="text-sm text-slate-500">
              共 {exam.questions.length} 道题 · 总分 {exam.totalScore} 分
            </p>
          </div>
          <div className="flex items-center gap-4">
            {exam.isTimed && exam.timeLimitMinutes && (
              <Timer
                startTime={new Date(submission.startTime)}
                timeLimitMinutes={exam.timeLimitMinutes}
                onTimeUp={handleTimeUp}
              />
            )}
            <Button
              variant="success"
              onClick={() => setShowConfirmModal(true)}
              loading={submitting}
            >
              提交试卷
            </Button>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <main className="pt-24 pb-8 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* 题目区域 */}
            <div className="lg:col-span-3">
              <QuestionCard
                question={currentQuestion}
                questionNumber={currentIndex + 1}
                totalQuestions={exam.questions.length}
                selectedAnswer={answers[currentQuestion.id]}
                onAnswerChange={(answer) =>
                  saveAnswer(currentQuestion.id, answer)
                }
                onPrev={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                onNext={() =>
                  setCurrentIndex((i) =>
                    Math.min(exam.questions.length - 1, i + 1)
                  )
                }
              />
            </div>

            {/* 答题卡 */}
            <div className="lg:col-span-1">
              <QuestionNav
                questions={exam.questions}
                answers={answers}
                currentIndex={currentIndex}
                onNavigate={setCurrentIndex}
              />
            </div>
          </div>
        </div>
      </main>

      {/* 确认提交弹窗 */}
      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="确认提交"
        size="sm"
      >
        <div className="space-y-4">
          {unansweredCount > 0 ? (
            <div className="bg-amber-50 border border-amber-200 text-amber-700 px-4 py-3 rounded-lg">
              您还有 <span className="font-bold">{unansweredCount}</span> 道题未作答
            </div>
          ) : (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
              您已完成所有题目的作答
            </div>
          )}
          <p className="text-slate-600">
            提交后将无法修改答案，确定要提交吗？
          </p>
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowConfirmModal(false)}
            >
              继续答题
            </Button>
            <Button
              variant="success"
              className="flex-1"
              onClick={handleSubmit}
              loading={submitting}
            >
              确认提交
            </Button>
          </div>
        </div>
      </Modal>

      {/* 结果弹窗 */}
      <Modal
        isOpen={showResultModal}
        onClose={() => router.push('/student/dashboard')}
        title="考试完成"
        size="sm"
      >
        {result && (
          <div className="space-y-6 text-center">
            <div className="py-6">
              <p className="text-6xl font-bold text-blue-600 mb-2">
                {result.totalScore}
              </p>
              <p className="text-slate-500">满分 {result.maxScore} 分</p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="bg-green-50 rounded-lg p-4">
                <p className="text-2xl font-bold text-green-600">
                  {result.correctCount}
                </p>
                <p className="text-sm text-slate-500">答对题数</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-2xl font-bold text-slate-600">
                  {result.totalQuestions - result.correctCount}
                </p>
                <p className="text-sm text-slate-500">答错题数</p>
              </div>
            </div>
            <div className="pt-4">
              <p
                className={`text-lg font-medium ${
                  result.totalScore >= result.maxScore * 0.6
                    ? 'text-green-600'
                    : 'text-red-600'
                }`}
              >
                {result.totalScore >= result.maxScore * 0.6
                  ? '🎉 恭喜通过！'
                  : '继续努力！'}
              </p>
            </div>
            <Button
              className="w-full"
              onClick={() => router.push('/student/dashboard')}
            >
              返回仪表盘
            </Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
