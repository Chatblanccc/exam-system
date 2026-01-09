// 保存答案 API

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 保存/更新单个答案
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'STUDENT') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const { id: submissionId } = await params
    const body = await request.json()
    const { questionId, answer } = body

    if (!questionId) {
      return NextResponse.json({ error: '请指定题目' }, { status: 400 })
    }

    // 验证提交记录
    const submission = await prisma.examSubmission.findUnique({
      where: { id: submissionId },
      include: {
        exam: true,
      },
    })

    if (!submission) {
      return NextResponse.json({ error: '提交记录不存在' }, { status: 404 })
    }

    if (submission.studentId !== session.user.id) {
      return NextResponse.json({ error: '无权操作' }, { status: 403 })
    }

    if (submission.status !== 'IN_PROGRESS') {
      return NextResponse.json({ error: '考试已结束，无法修改答案' }, { status: 400 })
    }

    // 检查考试是否超时
    if (submission.exam.isTimed && submission.exam.timeLimitMinutes) {
      const startTime = new Date(submission.startTime).getTime()
      const timeLimit = submission.exam.timeLimitMinutes * 60 * 1000
      const now = Date.now()

      if (now - startTime > timeLimit) {
        return NextResponse.json({ error: '考试时间已到' }, { status: 400 })
      }
    }

    // 更新答案
    const updatedAnswer = await prisma.answer.upsert({
      where: {
        submissionId_questionId: {
          submissionId,
          questionId,
        },
      },
      update: {
        studentAnswer: answer,
      },
      create: {
        submissionId,
        questionId,
        studentAnswer: answer,
      },
    })

    return NextResponse.json({
      success: true,
      data: updatedAnswer,
    })
  } catch (error) {
    console.error('保存答案失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}
