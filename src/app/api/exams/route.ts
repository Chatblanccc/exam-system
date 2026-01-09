// 考试管理 API

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 获取考试列表
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const role = session.user.role

    let exams

    if (role === 'TEACHER') {
      // 教师获取自己创建的考试
      exams = await prisma.exam.findMany({
        where: { teacherId: session.user.id },
        include: {
          _count: {
            select: {
              questions: true,
              submissions: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })
    } else if (role === 'STUDENT') {
      // 学生获取已发布的考试
      const now = new Date()
      exams = await prisma.exam.findMany({
        where: {
          isPublished: true,
          OR: [
            { startTime: null },
            { startTime: { lte: now } },
          ],
        },
        include: {
          _count: {
            select: { questions: true },
          },
          submissions: {
            where: { studentId: session.user.id },
            select: {
              id: true,
              status: true,
              totalScore: true,
              submitTime: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })
    } else {
      // 管理员获取所有考试
      exams = await prisma.exam.findMany({
        include: {
          teacher: {
            select: { name: true },
          },
          _count: {
            select: {
              questions: true,
              submissions: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })
    }

    return NextResponse.json({ success: true, data: exams })
  } catch (error) {
    console.error('获取考试列表失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}

// 创建考试
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'TEACHER') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const body = await request.json()
    const { title, description, timeLimitMinutes, isTimed, startTime, endTime, questions } = body

    if (!title) {
      return NextResponse.json({ error: '请输入考试标题' }, { status: 400 })
    }

    if (!questions || questions.length === 0) {
      return NextResponse.json({ error: '请添加至少一道题目' }, { status: 400 })
    }

    // 计算总分
    const totalScore = questions.reduce(
      (sum: number, q: { score: number }) => sum + (q.score || 1),
      0
    )

    // 创建考试和题目
    const exam = await prisma.exam.create({
      data: {
        title,
        description,
        timeLimitMinutes: isTimed ? timeLimitMinutes : null,
        isTimed: isTimed || false,
        startTime: startTime ? new Date(startTime) : null,
        endTime: endTime ? new Date(endTime) : null,
        totalScore,
        teacherId: session.user.id,
        questions: {
          create: questions.map(
            (
              q: {
                type: string
                content: string
                contentHtml?: string
                images?: string[]
                options?: string[]
                optionsHtml?: string[]
                correctAnswer: string
                score?: number
              },
              index: number
            ) => ({
              type: q.type,
              content: q.content,
              contentHtml: q.contentHtml || null,
              images: q.images || null,
              options: q.options || null,
              optionsHtml: q.optionsHtml || null,
              correctAnswer: q.correctAnswer,
              orderNum: index + 1,
              score: q.score || 1,
            })
          ),
        },
      },
      include: {
        questions: true,
      },
    })

    return NextResponse.json({
      success: true,
      data: exam,
      message: '考试创建成功',
    })
  } catch (error) {
    console.error('创建考试失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}
