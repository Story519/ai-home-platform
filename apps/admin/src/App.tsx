import { useEffect, useState } from 'react'
import { Layout, Typography, Card, Spin, Alert } from 'antd'
// Ant Design 6（与规划 5.x 用法一致：reset + 组件）
import 'antd/dist/reset.css'

const { Header, Content } = Layout
const { Title, Text } = Typography

type Health = { ok: boolean; service: string }

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/v1/health')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then((data: Health) => setHealth(data))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ color: '#fff', lineHeight: '64px' }}>
        AI 家装 · 管理端
      </Header>
      <Content style={{ padding: 24 }}>
        <Title level={4} style={{ marginTop: 0 }}>
          服务状态
        </Title>
        <Card style={{ maxWidth: 480 }}>
          {loading && <Spin />}
          {error && (
            <Alert
              type="warning"
              showIcon
              message="无法连接 API"
              description={
                <>
                  <Text>{error}</Text>
                  <br />
                  <Text type="secondary">
                    请先在本机运行 <code>pnpm dev:api</code>（端口 3000）。
                  </Text>
                </>
              }
            />
          )}
          {!loading && !error && health && (
            <pre>{JSON.stringify(health, null, 2)}</pre>
          )}
        </Card>
      </Content>
    </Layout>
  )
}

export default App
