'use client'

import { useEffect, useState } from 'react'
import { Card, CardHeader, CardBody, Button, Modal, Input } from '@/components/ui'

interface User {
  id: string
  username: string
  name: string
  role: string
  createdAt: string
  _count: {
    exams: number
    submissions: number
  }
}

interface CreatedUser {
  username: string
  password: string
  name: string
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showBatchModal, setShowBatchModal] = useState(false)
  const [showBatchResultModal, setShowBatchResultModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [filterRole, setFilterRole] = useState<string>('')
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    role: 'STUDENT',
  })
  const [batchFormData, setBatchFormData] = useState({
    prefix: 'student',
    startNumber: 1,
    count: 10,
    namePrefix: '学生',
    defaultPassword: '123456',
  })
  const [batchResult, setBatchResult] = useState<CreatedUser[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    fetchUsers()
  }, [filterRole])

  const fetchUsers = async () => {
    try {
      const url = filterRole ? `/api/users?role=${filterRole}` : '/api/users'
      const res = await fetch(url)
      const data = await res.json()
      if (data.success) {
        setUsers(data.data)
      }
    } catch (error) {
      console.error('获取用户列表失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async () => {
    setError(null)
    setSubmitting(true)

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || '创建失败')
      }

      setShowCreateModal(false)
      setFormData({ username: '', password: '', name: '', role: 'STUDENT' })
      fetchUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleBatchCreate = async () => {
    setError(null)
    setSubmitting(true)

    try {
      const res = await fetch('/api/users/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(batchFormData),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || '批量创建失败')
      }

      setBatchResult(data.data.users)
      setShowBatchModal(false)
      setShowBatchResultModal(true)
      fetchUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : '批量创建失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async () => {
    if (!selectedUser) return
    setError(null)
    setSubmitting(true)

    try {
      const res = await fetch(`/api/users/${selectedUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          role: formData.role,
          password: formData.password || undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || '更新失败')
      }

      setShowEditModal(false)
      setSelectedUser(null)
      fetchUsers()
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (userId: string) => {
    if (!confirm('确定要删除这个用户吗？')) return

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        fetchUsers()
      } else {
        const data = await res.json()
        alert(data.error || '删除失败')
      }
    } catch (error) {
      console.error('删除用户失败:', error)
    }
  }

  const handleExport = async (role?: string) => {
    setExporting(true)
    try {
      const url = role ? `/api/users/export?role=${role}` : '/api/users/export'
      const res = await fetch(url)
      
      if (!res.ok) {
        throw new Error('导出失败')
      }

      const blob = await res.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = `用户列表_${role ? roleLabels[role] : '全部'}_${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(downloadUrl)
    } catch (error) {
      console.error('导出失败:', error)
      alert('导出失败')
    } finally {
      setExporting(false)
    }
  }

  const handleExportBatchResult = () => {
    if (batchResult.length === 0) return

    const BOM = '\uFEFF'
    const headers = ['用户名', '密码', '姓名']
    const rows = batchResult.map((u) => [u.username, u.password, u.name])
    
    const csvContent =
      BOM +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `新建学生账号_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
  }

  const openEditModal = (user: User) => {
    setSelectedUser(user)
    setFormData({
      username: user.username,
      password: '',
      name: user.name,
      role: user.role,
    })
    setError(null)
    setShowEditModal(true)
  }

  const roleLabels: Record<string, string> = {
    ADMIN: '管理员',
    TEACHER: '教师',
    STUDENT: '学生',
  }

  const roleColors: Record<string, string> = {
    ADMIN: 'bg-purple-100 text-purple-700',
    TEACHER: 'bg-blue-100 text-blue-700',
    STUDENT: 'bg-green-100 text-green-700',
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">用户管理</h1>
        <div className="flex items-center gap-3">
          {/* 导出按钮 */}
          <div className="relative group">
            <Button
              variant="outline"
              disabled={exporting}
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              {exporting ? '导出中...' : '导出'}
            </Button>
            <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-lg shadow-lg border border-slate-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              <button
                onClick={() => handleExport()}
                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 rounded-t-lg"
              >
                导出全部
              </button>
              <button
                onClick={() => handleExport('STUDENT')}
                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
              >
                仅导出学生
              </button>
              <button
                onClick={() => handleExport('TEACHER')}
                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 rounded-b-lg"
              >
                仅导出教师
              </button>
            </div>
          </div>

          {/* 批量创建按钮 */}
          <Button
            variant="outline"
            onClick={() => {
              setBatchFormData({
                prefix: 'student',
                startNumber: 1,
                count: 10,
                namePrefix: '学生',
                defaultPassword: '123456',
              })
              setError(null)
              setShowBatchModal(true)
            }}
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            批量创建
          </Button>

          {/* 单个创建按钮 */}
          <Button
            onClick={() => {
              setFormData({ username: '', password: '', name: '', role: 'STUDENT' })
              setError(null)
              setShowCreateModal(true)
            }}
          >
            <svg
              className="w-5 h-5 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            添加用户
          </Button>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardBody className="text-center py-6">
            <p className="text-3xl font-bold text-slate-900">{users.length}</p>
            <p className="text-sm text-slate-500">总用户数</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-6">
            <p className="text-3xl font-bold text-purple-600">
              {users.filter((u) => u.role === 'ADMIN').length}
            </p>
            <p className="text-sm text-slate-500">管理员</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-6">
            <p className="text-3xl font-bold text-blue-600">
              {users.filter((u) => u.role === 'TEACHER').length}
            </p>
            <p className="text-sm text-slate-500">教师</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="text-center py-6">
            <p className="text-3xl font-bold text-green-600">
              {users.filter((u) => u.role === 'STUDENT').length}
            </p>
            <p className="text-sm text-slate-500">学生</p>
          </CardBody>
        </Card>
      </div>

      {/* 筛选 */}
      <div className="flex items-center gap-4">
        <span className="text-sm text-slate-600">筛选角色:</span>
        <div className="flex gap-2">
          {['', 'ADMIN', 'TEACHER', 'STUDENT'].map((role) => (
            <button
              key={role}
              onClick={() => setFilterRole(role)}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filterRole === role
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {role === '' ? '全部' : roleLabels[role]}
            </button>
          ))}
        </div>
      </div>

      {/* 用户列表 */}
      <Card>
        <CardBody className="p-0">
          <table className="w-full">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                  用户名
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                  姓名
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                  角色
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                  统计
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-slate-600">
                  创建时间
                </th>
                <th className="px-6 py-3 text-right text-sm font-medium text-slate-600">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">
                    {user.username}
                  </td>
                  <td className="px-6 py-4 text-slate-600">{user.name}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${
                        roleColors[user.role]
                      }`}
                    >
                      {roleLabels[user.role]}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {user.role === 'TEACHER' && `${user._count.exams} 份试卷`}
                    {user.role === 'STUDENT' && `${user._count.submissions} 次考试`}
                    {user.role === 'ADMIN' && '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {new Date(user.createdAt).toLocaleDateString('zh-CN')}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(user)}
                      >
                        编辑
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDelete(user.id)}
                      >
                        删除
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardBody>
      </Card>

      {/* 创建用户弹窗 */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="添加用户"
        size="md"
      >
        <div className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}
          <Input
            label="用户名"
            placeholder="请输入用户名"
            value={formData.username}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, username: e.target.value }))
            }
          />
          <Input
            label="密码"
            type="password"
            placeholder="请输入密码"
            value={formData.password}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, password: e.target.value }))
            }
          />
          <Input
            label="姓名"
            placeholder="请输入姓名"
            value={formData.name}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, name: e.target.value }))
            }
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              角色
            </label>
            <select
              value={formData.role}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, role: e.target.value }))
              }
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="STUDENT">学生</option>
              <option value="TEACHER">教师</option>
              <option value="ADMIN">管理员</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowCreateModal(false)}
            >
              取消
            </Button>
            <Button className="flex-1" onClick={handleCreate} loading={submitting}>
              创建
            </Button>
          </div>
        </div>
      </Modal>

      {/* 编辑用户弹窗 */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="编辑用户"
        size="md"
      >
        <div className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}
          <Input
            label="用户名"
            value={formData.username}
            disabled
            className="bg-slate-100"
          />
          <Input
            label="新密码（留空则不修改）"
            type="password"
            placeholder="请输入新密码"
            value={formData.password}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, password: e.target.value }))
            }
          />
          <Input
            label="姓名"
            placeholder="请输入姓名"
            value={formData.name}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, name: e.target.value }))
            }
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              角色
            </label>
            <select
              value={formData.role}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, role: e.target.value }))
              }
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="STUDENT">学生</option>
              <option value="TEACHER">教师</option>
              <option value="ADMIN">管理员</option>
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowEditModal(false)}
            >
              取消
            </Button>
            <Button className="flex-1" onClick={handleUpdate} loading={submitting}>
              保存
            </Button>
          </div>
        </div>
      </Modal>

      {/* 批量创建弹窗 */}
      <Modal
        isOpen={showBatchModal}
        onClose={() => setShowBatchModal(false)}
        title="批量创建学生账号"
        size="md"
      >
        <div className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-blue-800 mb-2">生成规则说明</h4>
            <p className="text-sm text-blue-700">
              用户名格式：<span className="font-mono bg-blue-100 px-1 rounded">{batchFormData.prefix}</span> + 编号（如 student001, student002...）
            </p>
          </div>

          <Input
            label="用户名前缀"
            placeholder="如 student"
            value={batchFormData.prefix}
            onChange={(e) =>
              setBatchFormData((prev) => ({ ...prev, prefix: e.target.value }))
            }
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="起始编号"
              type="number"
              min={1}
              value={batchFormData.startNumber}
              onChange={(e) =>
                setBatchFormData((prev) => ({
                  ...prev,
                  startNumber: parseInt(e.target.value) || 1,
                }))
              }
            />
            <Input
              label="创建数量"
              type="number"
              min={1}
              max={500}
              value={batchFormData.count}
              onChange={(e) =>
                setBatchFormData((prev) => ({
                  ...prev,
                  count: parseInt(e.target.value) || 1,
                }))
              }
            />
          </div>

          <Input
            label="姓名前缀"
            placeholder="如 学生"
            value={batchFormData.namePrefix}
            onChange={(e) =>
              setBatchFormData((prev) => ({ ...prev, namePrefix: e.target.value }))
            }
          />

          <Input
            label="默认密码"
            placeholder="所有账号的初始密码"
            value={batchFormData.defaultPassword}
            onChange={(e) =>
              setBatchFormData((prev) => ({
                ...prev,
                defaultPassword: e.target.value,
              }))
            }
          />

          <div className="bg-slate-50 rounded-lg p-4">
            <h4 className="text-sm font-medium text-slate-700 mb-2">预览</h4>
            <div className="text-sm text-slate-600 space-y-1">
              <p>
                将创建 <span className="font-semibold text-blue-600">{batchFormData.count}</span> 个学生账号
              </p>
              <p>
                用户名范围：
                <span className="font-mono text-slate-800">
                  {batchFormData.prefix}
                  {String(batchFormData.startNumber).padStart(3, '0')}
                </span>
                {' ~ '}
                <span className="font-mono text-slate-800">
                  {batchFormData.prefix}
                  {String(batchFormData.startNumber + batchFormData.count - 1).padStart(3, '0')}
                </span>
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setShowBatchModal(false)}
            >
              取消
            </Button>
            <Button
              className="flex-1"
              onClick={handleBatchCreate}
              loading={submitting}
            >
              创建
            </Button>
          </div>
        </div>
      </Modal>

      {/* 批量创建结果弹窗 */}
      <Modal
        isOpen={showBatchResultModal}
        onClose={() => setShowBatchResultModal(false)}
        title="创建成功"
        size="lg"
      >
        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <svg
                className="w-5 h-5 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span className="text-green-800 font-medium">
                成功创建 {batchResult.length} 个学生账号
              </span>
            </div>
          </div>

          <div className="border rounded-lg overflow-hidden max-h-64 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-slate-600">
                    用户名
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-slate-600">
                    密码
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-slate-600">
                    姓名
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batchResult.map((user, index) => (
                  <tr key={index} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-mono text-slate-900">
                      {user.username}
                    </td>
                    <td className="px-4 py-2 font-mono text-slate-600">
                      {user.password}
                    </td>
                    <td className="px-4 py-2 text-slate-600">{user.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleExportBatchResult}
            >
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              导出账号列表
            </Button>
            <Button
              className="flex-1"
              onClick={() => setShowBatchResultModal(false)}
            >
              完成
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
