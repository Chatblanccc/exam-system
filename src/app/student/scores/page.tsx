'use client'

import { useEffect, useState } from 'react'
import { Card, CardBody } from '@/components/ui'

interface Submission {
  id: string
  status: string
  totalScore: number | null
  submitTime: string | null
  createdAt: string
  exam: {
    title: string
    totalScore: number
  }
}

export default function StudentScoresPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSubmissions()
  }, [])

  const fetchSubmissions = async () => {
    try {
      const res = await fetch('/api/submissions')
      const data = await res.json()
      if (data.success) {
        setSubmissions(
          data.data.filter((s: Submission) => s.status === 'GRADED')
        )
      }
    } catch (error) {
      console.error('获取成绩失败:', error)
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

  // 计算统计数据
  const totalExams = submissions.length
  const totalScore = submissions.reduce(
    (sum, s) => sum + (s.totalScore || 0),
    0
  )
  const totalMaxScore = submissions.reduce(
    (sum, s) => sum + s.exam.totalScore,
    0
  )
  const averagePercentage =
    totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0
  const passCount = submissions.filter(
    (s) => (s.totalScore || 0) >= s.exam.totalScore * 0.6
  ).length

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">我的成绩</h1>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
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
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <p className="text-3xl font-bold text-slate-900">{totalExams}</p>
            <p className="text-sm text-slate-500">已完成考试</p>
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
            <p className="text-3xl font-bold text-slate-900">{passCount}</p>
            <p className="text-sm text-slate-500">通过考试</p>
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
            <p className="text-3xl font-bold text-slate-900">
              {averagePercentage}%
            </p>
            <p className="text-sm text-slate-500">平均正确率</p>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="text-center py-6">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg
                className="w-6 h-6 text-amber-600"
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
            </div>
            <p className="text-3xl font-bold text-slate-900">{totalScore}</p>
            <p className="text-sm text-slate-500">累计得分</p>
          </CardBody>
        </Card>
      </div>

      {/* 成绩列表 */}
      <Card>
        <CardBody className="p-0">
          {submissions.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              暂无考试成绩记录
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    考试名称
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    得分
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    正确率
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    状态
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    提交时间
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {submissions.map((sub) => {
                  const score = sub.totalScore || 0
                  const maxScore = sub.exam.totalScore
                  const percentage = Math.round((score / maxScore) * 100)
                  const passed = percentage >= 60

                  return (
                    <tr key={sub.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <span className="font-medium text-slate-900">
                          {sub.exam.title}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-lg font-bold ${
                            passed ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {score}
                        </span>
                        <span className="text-slate-400"> / {maxScore}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                passed ? 'bg-green-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm text-slate-600">
                            {percentage}%
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                            passed
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {passed ? '通过' : '未通过'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        {sub.submitTime
                          ? new Date(sub.submitTime).toLocaleString('zh-CN')
                          : '-'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
