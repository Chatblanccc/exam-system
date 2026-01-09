'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardHeader, CardBody, Button } from '@/components/ui'

interface ExamWithSubmission {
  id: string
  title: string
  description: string | null
  isTimed: boolean
  timeLimitMinutes: number | null
  totalScore: number
  _count: {
    questions: number
  }
  submissions: {
    id: string
    status: string
    totalScore: number | null
    submitTime: string | null
  }[]
}

export default function StudentDashboard() {
  const [exams, setExams] = useState<ExamWithSubmission[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchExams()
  }, [])

  const fetchExams = async () => {
    try {
      const res = await fetch('/api/exams')
      const data = await res.json()
      if (data.success) {
        setExams(data.data)
      }
    } catch (error) {
      console.error('获取考试列表失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const availableExams = exams.filter(
    (e) => e.submissions.length === 0 || e.submissions[0].status === 'IN_PROGRESS'
  )
  const completedExams = exams.filter(
    (e) => e.submissions.length > 0 && e.submissions[0].status === 'GRADED'
  )

  const averageScore =
    completedExams.length > 0
      ? Math.round(
          (completedExams.reduce(
            (sum, e) => sum + (e.submissions[0].totalScore || 0),
            0
          ) /
            completedExams.reduce((sum, e) => sum + e.totalScore, 0)) *
            100
        )
      : 0

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-slate-900">学生仪表盘</h1>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardBody className="text-center py-6">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg
                className="w-6 h-6 text-blue-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
            <p className="text-3xl font-bold text-slate-900">
              {availableExams.length}
            </p>
            <p className="text-sm text-slate-500">待完成考试</p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="text-center py-6">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg
                className="w-6 h-6 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="text-3xl font-bold text-slate-900">
              {completedExams.length}
            </p>
            <p className="text-sm text-slate-500">已完成考试</p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="text-center py-6">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg
                className="w-6 h-6 text-purple-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                />
              </svg>
            </div>
            <p className="text-3xl font-bold text-slate-900">{averageScore}%</p>
            <p className="text-sm text-slate-500">平均正确率</p>
          </CardBody>
        </Card>
      </div>

      {/* 待完成考试 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">待完成考试</h2>
            <Link
              href="/student/exams"
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              查看全部 →
            </Link>
          </div>
        </CardHeader>
        <CardBody className="p-0">
          {loading ? (
            <div className="p-8 text-center text-slate-500">加载中...</div>
          ) : availableExams.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              暂无待完成的考试
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {availableExams.slice(0, 5).map((exam) => {
                const inProgress =
                  exam.submissions.length > 0 &&
                  exam.submissions[0].status === 'IN_PROGRESS'
                return (
                  <div
                    key={exam.id}
                    className="px-6 py-4 flex items-center justify-between hover:bg-slate-50"
                  >
                    <div>
                      <h3 className="font-medium text-slate-900">{exam.title}</h3>
                      <p className="text-sm text-slate-500">
                        {exam._count.questions} 道题 · {exam.totalScore} 分
                        {exam.isTimed &&
                          exam.timeLimitMinutes &&
                          ` · ${exam.timeLimitMinutes} 分钟`}
                      </p>
                    </div>
                    <Link href={`/student/exam/${exam.id}`}>
                      <Button variant={inProgress ? 'success' : 'primary'}>
                        {inProgress ? '继续答题' : '开始考试'}
                      </Button>
                    </Link>
                  </div>
                )
              })}
            </div>
          )}
        </CardBody>
      </Card>

      {/* 最近成绩 */}
      {completedExams.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">最近成绩</h2>
              <Link
                href="/student/scores"
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                查看全部 →
              </Link>
            </div>
          </CardHeader>
          <CardBody className="p-0">
            <div className="divide-y divide-slate-200">
              {completedExams.slice(0, 5).map((exam) => {
                const score = exam.submissions[0].totalScore || 0
                const percentage = Math.round((score / exam.totalScore) * 100)
                return (
                  <div
                    key={exam.id}
                    className="px-6 py-4 flex items-center justify-between"
                  >
                    <div>
                      <h3 className="font-medium text-slate-900">{exam.title}</h3>
                      <p className="text-sm text-slate-500">
                        提交时间:{' '}
                        {exam.submissions[0].submitTime
                          ? new Date(
                              exam.submissions[0].submitTime
                            ).toLocaleString('zh-CN')
                          : '-'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-xl font-bold ${
                          percentage >= 60 ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {score} / {exam.totalScore}
                      </p>
                      <p className="text-sm text-slate-500">{percentage}%</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  )
}
