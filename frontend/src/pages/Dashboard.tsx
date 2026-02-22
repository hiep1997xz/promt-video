import { Link } from 'react-router-dom'
import {
  Package,
  FileText,
  Video,
  Wand2,
  Zap,
  BarChart3,
  Share2,
} from 'lucide-react'

const quickActions = [
  {
    title: 'Sản phẩm',
    description: 'Quản lý sản phẩm affiliate',
    icon: Package,
    href: '/products',
    color: 'bg-blue-500',
  },
  {
    title: 'Templates',
    description: 'Quản lý kịch bản mẫu',
    icon: FileText,
    href: '/templates',
    color: 'bg-purple-500',
  },
  {
    title: 'Tạo Kịch Bản',
    description: 'Tạo kịch bản bằng AI',
    icon: Wand2,
    href: '/scripts/generate',
    color: 'bg-cyan-500',
  },
  {
    title: 'Batch Processing',
    description: 'Xử lý hàng loạt',
    icon: Zap,
    href: '/batch',
    color: 'bg-yellow-500',
  },
  {
    title: 'Videos',
    description: 'Quản lý videos',
    icon: Video,
    href: '/videos',
    color: 'bg-green-500',
  },
  {
    title: 'Đăng Video',
    description: 'Đăng lên mạng xã hội',
    icon: Share2,
    href: '/publish',
    color: 'bg-pink-500',
  },
  {
    title: 'Analytics',
    description: 'Thống kê hiệu suất',
    icon: BarChart3,
    href: '/analytics',
    color: 'bg-indigo-500',
  },
]

const stats = [
  {
    label: 'Tổng sản phẩm',
    value: '0',
    icon: Package,
    color: 'text-blue-500',
  },
  {
    label: 'Video đã tạo',
    value: '0',
    icon: Video,
    color: 'text-green-500',
  },
  {
    label: 'Templates',
    value: '0',
    icon: FileText,
    color: 'text-purple-500',
  },
  {
    label: 'Đang xử lý',
    value: '0',
    icon: Zap,
    color: 'text-yellow-500',
  },
]

export default function Dashboard() {
  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Video Prompt Generator</h1>
        <p className="text-muted-foreground">
          Hệ thống tạo video affiliate marketing tự động
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="p-4 rounded-lg border border-border bg-card"
          >
            <div className="flex items-center justify-between mb-2">
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
              <span className="text-2xl font-bold">{stat.value}</span>
            </div>
            <p className="text-sm text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => (
            <Link
              key={action.title}
              to={action.href}
              className="group p-4 rounded-lg border border-border bg-card hover:shadow-md transition-shadow"
            >
              <div
                className={`w-12 h-12 rounded-lg ${action.color} flex items-center justify-center mb-3`}
              >
                <action.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-semibold mb-1 group-hover:text-primary transition-colors">
                {action.title}
              </h3>
              <p className="text-sm text-muted-foreground">{action.description}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Hoạt động gần đây</h2>
        <div className="p-8 rounded-lg border border-border bg-card text-center">
          <BarChart3 className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
          <p className="text-muted-foreground">Chưa có hoạt động nào</p>
          <p className="text-sm text-muted-foreground mt-1">
            Bắt đầu bằng cách thêm sản phẩm hoặc tạo video
          </p>
        </div>
      </div>
    </div>
  )
}
