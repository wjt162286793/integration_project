import { use } from 'echarts/core'
import { LineChart, PieChart } from 'echarts/charts'
import { LegendComponent } from 'echarts/components'
import type { Overview } from '@/api'
import { useEffect, useState } from 'react'
import { Alert, Spin } from 'antd'
import { chartOverviewApi } from '@/api'
import './index.less'
import LeftCom from './leftCom'
import RightCom from './rightCom'
import MapCom from './mapCom'
import { useUiLocale } from '@/hooks/useUiLocale'

use([LineChart, PieChart, LegendComponent])

export default function ChartDashboard() {
  const locale = useUiLocale()
  const isEnglish = locale === 'en-US'
  const [overview, setOverview] = useState<Overview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    chartOverviewApi().then((response) => {
      if (response?.code !== 200) throw new Error(response?.msg || (isEnglish ? 'Failed to load dashboard data' : '看板数据加载失败'))
      setOverview(response.data)
    }).catch((reason: Error) => setError(reason?.message || (isEnglish ? 'Failed to load dashboard data' : '看板数据加载失败'))).finally(() => setLoading(false))
  }, [isEnglish])

  return (
    <div className='chartDataBox'>
      <div className='titleBox'>
        {isEnglish ? 'Big Screen Dashboard' : '大屏数据看板'}
        <small>{isEnglish ? 'System demo data' : '数据来自系统演示统计'}</small>
      </div>
      {error ? <Alert type="error" showIcon message={error} /> : loading || !overview ? <div className="chart-loading"><Spin tip={isEnglish ? 'Loading dashboard data...' : '看板数据加载中'} /></div> : <div className='contentBox'>
       <LeftCom overview={overview} />
       <MapCom overview={overview.map} />
       <RightCom overview={overview} />
      </div>}
      </div>
  )
}
