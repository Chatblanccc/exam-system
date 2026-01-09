// 中间件 - 路由保护
import { auth } from '@/lib/auth'
import { NextResponse } from 'next/server'

export default auth((req) => {
  const { nextUrl } = req
  const isLoggedIn = !!req.auth
  const userRole = req.auth?.user?.role

  // 公开路由
  const publicRoutes = ['/login', '/api/auth']
  const isPublicRoute = publicRoutes.some(route => nextUrl.pathname.startsWith(route))

  // 未登录用户访问非公开页面时重定向到登录页
  if (!isLoggedIn && !isPublicRoute) {
    return NextResponse.redirect(new URL('/login', nextUrl))
  }

  // 已登录用户访问登录页时重定向到对应仪表盘
  if (isLoggedIn && nextUrl.pathname === '/login') {
    if (userRole === 'ADMIN') {
      return NextResponse.redirect(new URL('/admin/users', nextUrl))
    } else if (userRole === 'TEACHER') {
      return NextResponse.redirect(new URL('/teacher/dashboard', nextUrl))
    } else {
      return NextResponse.redirect(new URL('/student/dashboard', nextUrl))
    }
  }

  // 角色权限检查
  if (isLoggedIn) {
    // 学生只能访问学生端路由
    if (userRole === 'STUDENT' && (nextUrl.pathname.startsWith('/teacher') || nextUrl.pathname.startsWith('/admin'))) {
      return NextResponse.redirect(new URL('/student/dashboard', nextUrl))
    }

    // 教师不能访问管理员路由
    if (userRole === 'TEACHER' && nextUrl.pathname.startsWith('/admin')) {
      return NextResponse.redirect(new URL('/teacher/dashboard', nextUrl))
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
