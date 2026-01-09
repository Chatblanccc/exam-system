import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function Home() {
  const session = await auth()

  if (!session) {
    redirect('/login')
  }

  // 根据用户角色重定向到对应页面
  const role = session.user?.role

  if (role === 'ADMIN') {
    redirect('/admin/users')
  } else if (role === 'TEACHER') {
    redirect('/teacher/dashboard')
  } else {
    redirect('/student/dashboard')
  }
}
