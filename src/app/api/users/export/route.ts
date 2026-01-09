// 导出用户列表 API

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 导出用户列表为 CSV
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: '未授权访问' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')

    const users = await prisma.user.findMany({
      where: role ? { role: role as 'ADMIN' | 'TEACHER' | 'STUDENT' } : undefined,
      select: {
        username: true,
        name: true,
        role: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    const roleLabels: Record<string, string> = {
      ADMIN: '管理员',
      TEACHER: '教师',
      STUDENT: '学生',
    }

    // 生成 CSV 内容（带 BOM 以支持中文）
    const BOM = '\uFEFF'
    const headers = ['用户名', '姓名', '角色', '创建时间']
    const rows = users.map((user) => [
      user.username,
      user.name,
      roleLabels[user.role] || user.role,
      new Date(user.createdAt).toLocaleString('zh-CN'),
    ])

    const csvContent =
      BOM +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n')

    // 返回 CSV 文件
    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="users_${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    })
  } catch (error) {
    console.error('导出用户列表失败:', error)
    return NextResponse.json({ error: '服务器内部错误' }, { status: 500 })
  }
}
