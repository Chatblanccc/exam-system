// 提交考试 API

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'
import { gradeSubmission } from '@/lib/grading'

// 提交考试并评分
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'STUDENT') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const { id: submissionId } = await params

    // 获取提交记录
    const submission = await prisma.examSubmission.findUnique({
      where: { id: submissionId },
      include: {
        answers: true,
        exam: {
          include: {
            questions: true,
          },
        },
      },
    })

    if (!submission) {
      return NextResponse.json({ error: '提交记录不存在' }, { status: 404 })
    }

    if (submission.studentId !== session.user.id) {
      return NextResponse.json({ error: '无权操作' }, { status: 403 })
    }

    if (submission.status !== 'IN_PROGRESS') {
      return NextResponse.json({ error: '考试已提交' }, { status: 400 })
    }

    // 评分
    const gradingResult = await gradeSubmission(submission)

    // 更新提交记录和答案
    const updatedSubmission = await prisma.examSubmission.update({
      where: { id: submissionId },
      data: {
        status: 'GRADED',
        submitTime: new Date(),
        totalScore: gradingResult.totalScore,
        answers: {
          update: gradingResult.answers.map((a) => ({
            where: { id: a.id },
            data: {
              isCorrect: a.isCorrect,
              scoreEarned: a.scoreEarned,
            },
          })),
        },
      },
      include: {
        answers: {
          include: {
            question: true,
          },
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        submission: updatedSubmission,
        totalScore: gradingResult.totalScore,
        maxScore: submission.exam.totalScore,
        correctCount: gradingResult.correctCount,
        totalQuestions: submission.exam.questions.length,
      },
      message: '考试提交成功',
    })
  } catch (error) {
    console.error('提交考试失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}
