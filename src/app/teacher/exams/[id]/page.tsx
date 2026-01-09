'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardHeader, CardBody, Button } from '@/components/ui'

interface Question {
  id: string
  type: string
  content: string
  options: string[] | null
  correctAnswer: string
  orderNum: number
  score: number
}

interface Submission {
  id: string
  status: string
  totalScore: number | null
  submitTime: string | null
  student: {
    id: string
    name: string
    username: string
  }
}

interface Exam {
  id: string
  title: string
  description: string | null
  isPublished: boolean
  isTimed: boolean
  timeLimitMinutes: number | null
  startTime: string | null
  endTime: string | null
  totalScore: number
  createdAt: string
  questions: Question[]
  _count: {
    submissions: number
  }
}

export default function ExamDetailPage() {
  const params = useParams()
  const router = useRouter()
  const [exam, setExam] = useState<Exam | null>(null)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'questions' | 'submissions'>('questions')

  useEffect(() => {
    if (params.id) {
      fetchExam()
      fetchSubmissions()
    }
  }, [params.id])

  const fetchExam = async () => {
    try {
      const res = await fetch(`/api/exams/${params.id}`)
      const data = await res.json()
      if (data.success) {
        setExam(data.data)
      }
    } catch (error) {
      console.error('获取考试详情失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchSubmissions = async () => {
    try {
      const res = await fetch(`/api/submissions?examId=${params.id}`)
      const data = await res.json()
      if (data.success) {
        setSubmissions(data.data)
      }
    } catch (error) {
      console.error('获取提交记录失败:', error)
    }
  }

  const togglePublish = async () => {
    if (!exam) return
    try {
      const res = await fetch(`/api/exams/${exam.id}/publish`, {
        method: 'POST',
      })
      const data = await res.json()
      if (data.success) {
        setExam((prev) =>
          prev ? { ...prev, isPublished: data.data.isPublished } : null
        )
      }
    } catch (error) {
      console.error('发布失败:', error)
    }
  }

  const deleteExam = async () => {
    if (!exam || !confirm('确定要删除这份试卷吗？')) return
    try {
      const res = await fetch(`/api/exams/${exam.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        router.push('/teacher/exams')
      }
    } catch (error) {
      console.error('删除失败:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!exam) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">考试不存在</p>
      </div>
    )
  }

  // 计算统计数据
  const gradedSubmissions = submissions.filter(
    (s) => s.status === 'GRADED' && s.totalScore !== null
  )
  const scores = gradedSubmissions.map((s) => s.totalScore as number)
  const averageScore =
    scores.length > 0
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
      : 0
  const highestScore = scores.length > 0 ? Math.max(...scores) : 0
  const lowestScore = scores.length > 0 ? Math.min(...scores) : 0

  return (
    <div className="space-y-6">
      {/* 标题区域 */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-slate-900">{exam.title}</h1>
            <span
              className={`px-3 py-1 text-sm font-medium rounded-full ${
                exam.isPublished
                  ? 'bg-green-100 text-green-700'
                  : 'bg-amber-100 text-amber-700'
              }`}
            >
              {exam.isPublished ? '已发布' : '草稿'}
            </span>
          </div>
          {exam.description && (
            <p className="text-slate-500">{exam.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => router.push(`/teacher/exams/${exam.id}/analysis`)}
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            成绩分析
          </Button>
          <Button
            variant={exam.isPublished ? 'secondary' : 'success'}
            onClick={togglePublish}
          >
            {exam.isPublished ? '取消发布' : '发布考试'}
          </Button>
          <Button variant="danger" onClick={deleteExam}>
            删除
          </Button>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-slate-900">
              {exam.questions.length}
            </p>
            <p className="text-sm text-slate-500">总题数</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-slate-900">{exam.totalScore}</p>
            <p className="text-sm text-slate-500">总分</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-blue-600">
              {gradedSubmissions.length}
            </p>
            <p className="text-sm text-slate-500">已完成</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-green-600">{averageScore}</p>
            <p className="text-sm text-slate-500">平均分</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-4">
            <p className="text-2xl font-bold text-purple-600">
              {highestScore} / {lowestScore}
            </p>
            <p className="text-sm text-slate-500">最高/最低</p>
          </CardBody>
        </Card>
      </div>

      {/* 标签页切换 */}
      <div className="border-b border-slate-200">
        <nav className="flex gap-8">
          <button
            onClick={() => setActiveTab('questions')}
            className={`pb-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'questions'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            题目列表 ({exam.questions.length})
          </button>
          <button
            onClick={() => setActiveTab('submissions')}
            className={`pb-4 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'submissions'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            成绩记录 ({submissions.length})
          </button>
        </nav>
      </div>

      {/* 题目列表 */}
      {activeTab === 'questions' && (
        <div className="space-y-4">
          {exam.questions.map((question, index) => (
            <Card key={question.id}>
              <CardBody>
                <div className="flex items-start gap-4">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center text-white font-medium ${
                      question.type === 'SINGLE_CHOICE'
                        ? 'bg-blue-500'
                        : 'bg-green-500'
                    }`}
                  >
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`px-2 py-0.5 text-xs rounded ${
                          question.type === 'SINGLE_CHOICE'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {question.type === 'SINGLE_CHOICE' ? '单选题' : '判断题'}
                      </span>
                      <span className="text-sm text-slate-500">
                        {question.score} 分
                      </span>
                    </div>
                    <p className="text-slate-800 mb-3">{question.content}</p>
                    {question.options && (
                      <div className="space-y-2 mb-3">
                        {(question.options as string[]).map((opt, optIdx) => (
                          <div
                            key={optIdx}
                            className={`px-3 py-2 rounded-lg text-sm ${
                              opt.startsWith(question.correctAnswer)
                                ? 'bg-green-100 border border-green-300'
                                : 'bg-slate-50'
                            }`}
                          >
                            {opt}
                          </div>
                        ))}
                      </div>
                    )}
                    <p className="text-sm">
                      <span className="text-slate-500">正确答案：</span>
                      <span className="font-medium text-green-600">
                        {question.correctAnswer}
                      </span>
                    </p>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {/* 成绩记录 */}
      {activeTab === 'submissions' && (
        <Card>
          <CardBody className="p-0">
            {submissions.length === 0 ? (
              <div className="py-12 text-center text-slate-500">
                暂无学生提交记录
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                      学生
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                      学号
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                      状态
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                      得分
                    </th>
                    <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                      提交时间
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 text-sm text-slate-900">
                        {sub.student.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        {sub.student.username}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                            sub.status === 'GRADED'
                              ? 'bg-green-100 text-green-700'
                              : sub.status === 'SUBMITTED'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {sub.status === 'GRADED'
                            ? '已评分'
                            : sub.status === 'SUBMITTED'
                            ? '已提交'
                            : '进行中'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {sub.totalScore !== null ? (
                          <span
                            className={`font-medium ${
                              sub.totalScore >= exam.totalScore * 0.6
                                ? 'text-green-600'
                                : 'text-red-600'
                            }`}
                          >
                            {sub.totalScore} / {exam.totalScore}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        {sub.submitTime
                          ? new Date(sub.submitTime).toLocaleString('zh-CN')
                          : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  )
}
