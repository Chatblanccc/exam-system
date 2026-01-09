// 考试提交 API

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 开始考试（创建提交记录）
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'STUDENT') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const body = await request.json()
    const { examId } = body

    if (!examId) {
      return NextResponse.json({ error: '请指定考试' }, { status: 400 })
    }

    // 检查考试是否存在且已发布
    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        questions: {
          orderBy: { orderNum: 'asc' },
        },
      },
    })

    if (!exam) {
      return NextResponse.json({ error: '考试不存在' }, { status: 404 })
    }

    if (!exam.isPublished) {
      return NextResponse.json({ error: '考试尚未发布' }, { status: 400 })
    }

    // 检查考试时间
    const now = new Date()
    if (exam.startTime && now < exam.startTime) {
      return NextResponse.json({ error: '考试尚未开始' }, { status: 400 })
    }
    if (exam.endTime && now > exam.endTime) {
      return NextResponse.json({ error: '考试已结束' }, { status: 400 })
    }

    // 检查是否已有提交记录
    const existingSubmission = await prisma.examSubmission.findUnique({
      where: {
        examId_studentId: {
          examId,
          studentId: session.user.id,
        },
      },
      include: {
        answers: true,
      },
    })

    if (existingSubmission) {
      // 如果已提交，不能再次开始
      if (existingSubmission.status !== 'IN_PROGRESS') {
        return NextResponse.json(
          { error: '您已完成此考试' },
          { status: 400 }
        )
      }
      // 返回现有的提交记录
      return NextResponse.json({
        success: true,
        data: existingSubmission,
        message: '继续答题',
      })
    }

    // 创建新的提交记录和空白答案
    const submission = await prisma.examSubmission.create({
      data: {
        examId,
        studentId: session.user.id,
        status: 'IN_PROGRESS',
        answers: {
          create: exam.questions.map((q) => ({
            questionId: q.id,
            studentAnswer: null,
          })),
        },
      },
      include: {
        answers: true,
      },
    })

    return NextResponse.json({
      success: true,
      data: submission,
      message: '开始考试',
    })
  } catch (error) {
    console.error('开始考试失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}

// 获取学生的提交记录
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const examId = searchParams.get('examId')

    if (session.user.role === 'STUDENT') {
      // 学生获取自己的提交记录
      const submissions = await prisma.examSubmission.findMany({
        where: {
          studentId: session.user.id,
          ...(examId ? { examId } : {}),
        },
        include: {
          exam: {
            select: {
              title: true,
              totalScore: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })

      return NextResponse.json({ success: true, data: submissions })
    } else if (session.user.role === 'TEACHER') {
      // 教师获取某个考试的所有提交
      if (!examId) {
        return NextResponse.json({ error: '请指定考试' }, { status: 400 })
      }

      // 验证考试所有权
      const exam = await prisma.exam.findUnique({
        where: { id: examId },
      })

      if (!exam || exam.teacherId !== session.user.id) {
        return NextResponse.json({ error: '无权查看' }, { status: 403 })
      }

      const submissions = await prisma.examSubmission.findMany({
        where: { examId },
        include: {
          student: {
            select: {
              id: true,
              name: true,
              username: true,
            },
          },
        },
        orderBy: { submitTime: 'desc' },
      })

      return NextResponse.json({ success: true, data: submissions })
    }

    return NextResponse.json({ error: '无权访问' }, { status: 403 })
  } catch (error) {
    console.error('获取提交记录失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}
