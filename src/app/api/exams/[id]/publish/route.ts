// 发布/取消发布考试 API

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'TEACHER') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const { id } = await params

    // 验证考试所有权
    const existingExam = await prisma.exam.findUnique({
      where: { id },
      include: {
        _count: { select: { questions: true } },
      },
    })

    if (!existingExam) {
      return NextResponse.json({ error: '考试不存在' }, { status: 404 })
    }

    if (existingExam.teacherId !== session.user.id) {
      return NextResponse.json({ error: '无权操作此考试' }, { status: 403 })
    }

    // 发布前检查是否有题目
    if (!existingExam.isPublished && existingExam._count.questions === 0) {
      return NextResponse.json({ error: '请先添加题目再发布考试' }, { status: 400 })
    }

    const exam = await prisma.exam.update({
      where: { id },
      data: {
        isPublished: !existingExam.isPublished,
      },
    })

    return NextResponse.json({
      success: true,
      data: exam,
      message: exam.isPublished ? '考试已发布' : '考试已取消发布',
    })
  } catch (error) {
    console.error('发布考试失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}
