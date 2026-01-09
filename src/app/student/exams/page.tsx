'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardBody, Button } from '@/components/ui'

interface ExamWithSubmission {
  id: string
  title: string
  description: string | null
  isTimed: boolean
  timeLimitMinutes: number | null
  startTime: string | null
  endTime: string | null
  totalScore: number
  _count: {
    questions: number
  }
  submissions: {
    id: string
    status: string
    totalScore: number | null
  }[]
}

export default function StudentExamsPage() {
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const availableExams = exams.filter(
    (e) => e.submissions.length === 0 || e.submissions[0].status === 'IN_PROGRESS'
  )

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">可用考试</h1>

      {availableExams.length === 0 ? (
        <Card>
          <CardBody className="py-12 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-slate-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <p className="text-slate-500">暂无可用的考试</p>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-6">
          {availableExams.map((exam) => {
            const inProgress =
              exam.submissions.length > 0 &&
              exam.submissions[0].status === 'IN_PROGRESS'

            return (
              <Card key={exam.id} hover>
                <CardBody>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-slate-900">
                          {exam.title}
                        </h3>
                        {inProgress && (
                          <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-amber-100 text-amber-700">
                            进行中
                          </span>
                        )}
                      </div>
                      {exam.description && (
                        <p className="text-slate-500 text-sm mb-3">
                          {exam.description}
                        </p>
                      )}
                      <div className="flex items-center gap-6 text-sm text-slate-500">
                        <span className="flex items-center gap-1">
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
                              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                            />
                          </svg>
                          {exam._count.questions} 道题
                        </span>
                        <span className="flex items-center gap-1">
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
                              d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                            />
                          </svg>
                          {exam.totalScore} 分
                        </span>
                        {exam.isTimed && exam.timeLimitMinutes && (
                          <span className="flex items-center gap-1">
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
                                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                              />
                            </svg>
                            {exam.timeLimitMinutes} 分钟
                          </span>
                        )}
                      </div>
                    </div>
                    <Link href={`/student/exam/${exam.id}`}>
                      <Button variant={inProgress ? 'success' : 'primary'}>
                        {inProgress ? '继续答题' : '开始考试'}
                      </Button>
                    </Link>
                  </div>
                </CardBody>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
