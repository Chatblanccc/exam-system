'use client'

import { useEffect, useState } from 'react'
import { Card, CardHeader, CardBody } from '@/components/ui'

interface Exam {
  id: string
  title: string
  isPublished: boolean
  totalScore: number
  createdAt: string
  teacher: {
    name: string
  }
  _count: {
    questions: number
    submissions: number
  }
}

export default function AdminExamsPage() {
  const [exams, setExams] = useState<Exam[]>([])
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

  const publishedExams = exams.filter((e) => e.isPublished)
  const totalSubmissions = exams.reduce((sum, e) => sum + e._count.submissions, 0)
  const totalQuestions = exams.reduce((sum, e) => sum + e._count.questions, 0)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">考试概览</h1>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardBody className="text-center py-6">
            <p className="text-3xl font-bold text-slate-900">{exams.length}</p>
            <p className="text-sm text-slate-500">总考试数</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-6">
            <p className="text-3xl font-bold text-green-600">
              {publishedExams.length}
            </p>
            <p className="text-sm text-slate-500">已发布</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-6">
            <p className="text-3xl font-bold text-blue-600">{totalQuestions}</p>
            <p className="text-sm text-slate-500">总题目数</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-6">
            <p className="text-3xl font-bold text-purple-600">
              {totalSubmissions}
            </p>
            <p className="text-sm text-slate-500">总提交数</p>
          </CardBody>
        </Card>
      </div>

      {/* 考试列表 */}
      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">所有考试</h2>
        </CardHeader>
        <CardBody className="p-0">
          {exams.length === 0 ? (
            <div className="py-12 text-center text-slate-500">暂无考试记录</div>
          ) : (
            <table className="w-full">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    考试名称
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    创建教师
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    题目数
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    总分
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    提交数
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    状态
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                    创建时间
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {exams.map((exam) => (
                  <tr key={exam.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {exam.title}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {exam.teacher.name}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {exam._count.questions}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{exam.totalScore}</td>
                    <td className="px-6 py-4 text-slate-600">
                      {exam._count.submissions}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                          exam.isPublished
                            ? 'bg-green-100 text-green-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {exam.isPublished ? '已发布' : '草稿'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {new Date(exam.createdAt).toLocaleDateString('zh-CN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  )
}
